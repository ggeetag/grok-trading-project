import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { generateRecommendation } from "@/lib/recommendations";
import { fetchYahooDailyCandles } from "@/lib/yahoo";
import { computeTechnicals } from "@/lib/indicators";

const prisma = new PrismaClient();

/**
 * GET /api/companies
 * Returns screened companies with a live recommendation.
 * Fetches fresh Yahoo prices on the fly if the database does not have enough history.
 */
export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      orderBy: { qualityScore: "desc" },
    });

    const results = [];

    for (const c of companies) {
      let closes: number[] = [];
      let latestPrice: number | null = null;

      // Try stored prices first
      const stored = await prisma.price.findMany({
        where: { companyId: c.id },
        orderBy: { date: "desc" },
        take: 200,
      });
      if (stored.length >= 20) {
        closes = stored.map((p) => p.close).reverse();
        latestPrice = closes[closes.length - 1];
      } else {
        // Fallback: fetch fresh Yahoo data
        const yahoo = await fetchYahooDailyCandles(c.ticker, 200);
        if (yahoo?.c?.length) {
          closes = yahoo.c.filter((v): v is number => v != null);
          latestPrice = closes.length ? closes[closes.length - 1] : null;
        }
      }

      let rsi14: number | null = null;
      let aboveSma50 = false;
      let aboveSma200 = false;

      if (closes.length >= 15) {
        let gains = 0, losses = 0;
        for (let i = closes.length - 14; i < closes.length; i++) {
          const ch = closes[i] - closes[i - 1];
          if (ch > 0) gains += ch;
          else losses -= ch;
        }
        const avgGain = gains / 14;
        const avgLoss = losses / 14;
        rsi14 = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
      }
      if (closes.length >= 50 && latestPrice) {
        const sma50 = closes.slice(-50).reduce((a, b) => a + b, 0) / 50;
        aboveSma50 = latestPrice > sma50;
      }
      if (closes.length >= 200 && latestPrice) {
        const sma200 = closes.slice(-200).reduce((a, b) => a + b, 0) / 200;
        aboveSma200 = latestPrice > sma200;
      }

      const rec = generateRecommendation({
        qualityClass: c.qualityClass,
        qualityScore: c.qualityScore,
        price: latestPrice,
        rsi14,
        aboveSma50,
        aboveSma200,
      });

      results.push({
        ticker: c.ticker,
        name: c.name,
        sector: c.sector,
        qualityScore: c.qualityScore,
        qualityClass: c.qualityClass,
        marketCap: c.marketCap,
        lastUpdated: c.lastUpdated,
        currentPrice: latestPrice,
        signal: rec.signal,
        reasoning: rec.reasoning,
        targetPrice: rec.targetPrice,
        stopLoss: rec.stopLoss,
        hasTechnicals: closes.length >= 20,
      });
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load companies" }, { status: 500 });
  }
}
