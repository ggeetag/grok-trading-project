import { PrismaClient } from "@prisma/client";
import { fetchEdgarCompanyFacts, extractKeyMetrics } from "./edgar";
import { scoreFundamentals } from "./scoring";
import { fetchQuote, fetchDailyCandles, fetchCompanyProfile } from "./finnhub";
import { computeTechnicals } from "./indicators";
import { fetchYahooDailyCandles } from "./yahoo";

const prisma = new PrismaClient();

/**
 * Screen a single ticker:
 * 1. Pull fundamentals from SEC EDGAR
 * 2. Score quality (with fallback if EDGAR fails)
 * 3. Pull profile + quote from Finnhub
 * 4. Attempt daily candles (Finnhub first, Yahoo Finance fallback)
 * 5. Upsert Company + FundamentalSnapshot + Prices
 */
export async function screenTicker(ticker: string) {
  const upper = ticker.toUpperCase();
  console.log(`Screening ${upper}...`);

  // 1. Fundamentals
  const edgar = await fetchEdgarCompanyFacts(upper);
  let quality = null;
  let metrics = null;

  if (edgar) {
    metrics = extractKeyMetrics(edgar.facts);
    const revenue = metrics.revenue ?? 0;
    const netIncome = metrics.netIncome ?? 0;
    const profitMargin = revenue > 0 ? (netIncome / revenue) * 100 : null;
    const ocfPositive = (metrics.operatingCashFlow ?? 0) > 0;

    quality = scoreFundamentals({
      revenueGrowth: null,
      profitMargin,
      operatingCashFlowPositive: ocfPositive,
      marketCap: null,
    });
  }

  // Fallback so the table always shows a score
  if (!quality) {
    quality = {
      score: 55,
      classification: "deteriorating" as const,
      reasons: ["EDGAR data unavailable or incomplete – neutral score assigned"],
    };
  }

  // 2. Profile + quote
  const profile = await fetchCompanyProfile(upper);
  const quote = await fetchQuote(upper);

  // 3. Daily candles – try Finnhub first, fall back to Yahoo Finance (free, no key)
  const to = Math.floor(Date.now() / 1000);
  const from = to - 200 * 24 * 60 * 60;
  let candles = await fetchDailyCandles(upper, from, to);

  if (!candles || candles.s !== "ok" || !candles.c?.length) {
    console.log(`Finnhub candles unavailable for ${upper}, trying Yahoo Finance...`);
    const yahoo = await fetchYahooDailyCandles(upper, 200);
    if (yahoo && yahoo.c?.length) {
      candles = { s: "ok", ...yahoo };
    }
  }

  let technicals = null;
  if (candles && candles.s === "ok" && candles.c?.length) {
    // Filter out nulls that Yahoo sometimes returns
    const validCloses = candles.c.filter((v: number | null) => v != null);
    if (validCloses.length >= 20) {
      technicals = computeTechnicals(validCloses);
    }
  }

  // 4. Persist
  const company = await prisma.company.upsert({
    where: { ticker: upper },
    update: {
      name: profile?.name || edgar?.entityName || upper,
      sector: profile?.finnhubIndustry || undefined,
      marketCap: profile?.marketCapitalization ? profile.marketCapitalization * 1_000_000 : undefined,
      qualityScore: quality.score,
      qualityClass: quality.classification,
      lastUpdated: new Date(),
    },
    create: {
      ticker: upper,
      name: profile?.name || edgar?.entityName || upper,
      sector: profile?.finnhubIndustry,
      marketCap: profile?.marketCapitalization ? profile.marketCapitalization * 1_000_000 : undefined,
      qualityScore: quality.score,
      qualityClass: quality.classification,
    },
  });

  if (metrics && edgar) {
    await prisma.fundamentalSnapshot.create({
      data: {
        companyId: company.id,
        period: "latest",
        revenue: metrics.revenue,
        netIncome: metrics.netIncome,
        cashFlow: metrics.operatingCashFlow,
        totalAssets: metrics.totalAssets,
        totalDebt: metrics.totalLiabilities,
        equity: metrics.equity,
        asOfDate: new Date(),
        source: "SEC_EDGAR",
      },
    });
  }

  if (candles?.s === "ok" && candles.t) {
    for (let i = 0; i < candles.t.length; i++) {
      if (candles.c[i] == null || candles.o[i] == null) continue; // skip bad bars
      const date = new Date(candles.t[i] * 1000);
      await prisma.price.upsert({
        where: { companyId_date: { companyId: company.id, date } },
        update: {},
        create: {
          companyId: company.id,
          date,
          open: candles.o[i],
          high: candles.h[i],
          low: candles.l[i],
          close: candles.c[i],
          volume: candles.v[i] ?? 0,
          source: "yahoo",
        },
      });
    }
  }

  return {
    ticker: upper,
    name: company.name,
    qualityScore: quality.score,
    qualityClass: quality.classification,
    qualityReasons: quality.reasons,
    currentPrice: quote?.c ?? technicals?.price ?? null,
    technicals,
    hasFundamentals: !!edgar,
    hasPrices: !!candles?.c?.length,
  };
}

export async function screenMany(tickers: string[]) {
  const results = [];
  for (const t of tickers) {
    try {
      const r = await screenTicker(t);
      results.push(r);
      await new Promise((res) => setTimeout(res, 800));
    } catch (err) {
      console.error(`Failed ${t}:`, err);
      results.push({ ticker: t, error: String(err) });
    }
  }
  return results;
}
