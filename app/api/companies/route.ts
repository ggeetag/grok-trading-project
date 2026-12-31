import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { fullAnalysis } from "@/lib/analysis";
import { fetchYahooDailyCandles } from "@/lib/yahoo";

const prisma = new PrismaClient();

export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      orderBy: { qualityScore: "desc" },
    });

    const results = [];

    for (const c of companies) {
      let prices = await prisma.price.findMany({
        where: { companyId: c.id },
        orderBy: { date: "asc" },
        take: 400,
      });

      if (prices.length < 40) {
        const yahoo = await fetchYahooDailyCandles(c.ticker, 250);
        if (yahoo?.t && yahoo.c) {
          for (let i = 0; i < yahoo.t.length; i++) {
            if (yahoo.c[i] == null) continue;
            const date = new Date(yahoo.t[i] * 1000);
            try {
              await prisma.price.upsert({
                where: { companyId_date: { companyId: c.id, date } },
                update: {},
                create: {
                  companyId: c.id,
                  date,
                  open: yahoo.o[i] ?? yahoo.c[i],
                  high: yahoo.h[i] ?? yahoo.c[i],
                  low: yahoo.l[i] ?? yahoo.c[i],
                  close: yahoo.c[i],
                  volume: yahoo.v[i] ?? 0,
                  source: "yahoo",
                },
              });
            } catch {}
          }
          prices = await prisma.price.findMany({
            where: { companyId: c.id },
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

      const analysis = fullAnalysis(ohlcv);

      results.push({
        ticker: c.ticker,
        name: c.name,
        sector: c.sector,
        qualityScore: c.qualityScore,
        qualityClass: c.qualityClass,
        analysis,
      });
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load companies" }, { status: 500 });
  }
}
