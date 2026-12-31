import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { generateRecommendation } from "@/lib/recommendations";

const prisma = new PrismaClient();

/**
 * GET /api/companies
 * Returns screened companies with a live recommendation.
 */
export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      orderBy: { qualityScore: "desc" },
      include: {
        prices: {
          orderBy: { date: "desc" },
          take: 200,
        },
      },
    });

    const results = companies.map((c) => {
      const closes = c.prices.map((p) => p.close).reverse();
      const latestPrice = closes.length ? closes[closes.length - 1] : null;

      // Simple technicals from stored prices (if any)
      let rsi14: number | null = null;
      let aboveSma50 = false;
      let aboveSma200 = false;

      if (closes.length >= 15) {
        // lightweight RSI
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

      return {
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
      };
    });

    return NextResponse.json(results);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load companies" }, { status: 500 });
  }
}
