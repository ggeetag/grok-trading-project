import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { analyzeTechnicals } from "@/lib/technicals";
import { fetchYahooDailyCandles } from "@/lib/yahoo";
import { generateRecommendation } from "@/lib/recommendations";

const prisma = new PrismaClient();

export async function GET(
  request: Request,
  { params }: { params: { ticker: string } }
) {
  const ticker = params.ticker.toUpperCase();

  try {
    const company = await prisma.company.findUnique({ where: { ticker } });
    if (!company) {
      return NextResponse.json({ error: "Company not found. Screen it first." }, { status: 404 });
    }

    let prices = await prisma.price.findMany({
      where: { companyId: company.id },
      orderBy: { date: "asc" },
      take: 400,
    });

    if (prices.length < 30) {
      const yahoo = await fetchYahooDailyCandles(ticker, 365);
      if (yahoo?.t) {
        for (let i = 0; i < yahoo.t.length; i++) {
          if (yahoo.c[i] == null) continue;
          const date = new Date(yahoo.t[i] * 1000);
          await prisma.price.upsert({
            where: { companyId_date: { companyId: company.id, date } },
            update: {},
            create: {
              companyId: company.id,
              date,
              open: yahoo.o[i] ?? yahoo.c[i],
              high: yahoo.h[i] ?? yahoo.c[i],
              low: yahoo.l[i] ?? yahoo.c[i],
              close: yahoo.c[i],
              volume: yahoo.v[i] ?? 0,
              source: "yahoo",
            },
          });
        }
        prices = await prisma.price.findMany({
          where: { companyId: company.id },
          orderBy: { date: "asc" },
          take: 400,
        });
      }
    }

    const ohlcv = prices.map(p => ({
      date: p.date,
      open: p.open,
      high: p.high,
      low: p.low,
      close: p.close,
      volume: p.volume,
    }));

    const technicals = analyzeTechnicals(ohlcv);

    const rec = generateRecommendation({
      qualityClass: company.qualityClass,
      qualityScore: company.qualityScore,
      price: technicals?.currentPrice ?? null,
      rsi14: technicals?.rsi14 ?? null,
      aboveSma50: technicals?.sma50 != null && technicals.currentPrice > technicals.sma50,
      aboveSma200: technicals?.sma200 != null && technicals.currentPrice > technicals.sma200,
    });

    const entryLow = technicals?.supportLevels[0] ?? (technicals?.currentPrice ? technicals.currentPrice * 0.97 : null);
    const entryHigh = technicals?.currentPrice ? technicals.currentPrice * 1.01 : null;
    const stop = technicals?.supportLevels[1] ?? (technicals?.currentPrice ? technicals.currentPrice * 0.94 : null);
    const target1 = technicals?.resistanceLevels[0] ?? (technicals?.currentPrice ? technicals.currentPrice * 1.06 : null);
    const target2 = technicals?.resistanceLevels[1] ?? (technicals?.currentPrice ? technicals.currentPrice * 1.12 : null);

    return NextResponse.json({
      company: {
        ticker: company.ticker,
        name: company.name,
        sector: company.sector,
        qualityScore: company.qualityScore,
        qualityClass: company.qualityClass,
        marketCap: company.marketCap,
      },
      technicals,
      recommendation: {
        ...rec,
        entryZoneLow: entryLow,
        entryZoneHigh: entryHigh,
        stopLoss: stop,
        target1,
        target2,
        riskReward: stop && target1 && technicals?.currentPrice
          ? +((target1 - technicals.currentPrice) / (technicals.currentPrice - stop)).toFixed(2)
          : null,
      },
      prices: ohlcv.slice(-120).map(p => ({
        date: p.date.toISOString().slice(0, 10),
        open: p.open,
        high: p.high,
        low: p.low,
        close: p.close,
        volume: p.volume,
      })),
      dataSource: "Yahoo Finance (delayed) + SEC EDGAR",
      asOf: new Date().toISOString(),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load analysis" }, { status: 500 });
  }
}
