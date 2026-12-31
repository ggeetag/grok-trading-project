import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { fullAnalysis } from "@/lib/analysis";
import { fetchYahooDailyCandles } from "@/lib/yahoo";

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
      take: 500,
    });

    // Always try to ensure we have enough history
    if (prices.length < 60) {
      console.log(`Fetching Yahoo history for ${ticker} (currently ${prices.length} bars)`);
      const yahoo = await fetchYahooDailyCandles(ticker, 400);
      if (yahoo?.t && yahoo.c) {
        let added = 0;
        for (let i = 0; i < yahoo.t.length; i++) {
          if (yahoo.c[i] == null || isNaN(yahoo.c[i])) continue;
          const date = new Date(yahoo.t[i] * 1000);
          try {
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
            added++;
          } catch (e) {
            // ignore individual insert errors
          }
        }
        console.log(`Added/updated ${added} bars for ${ticker}`);
        prices = await prisma.price.findMany({
          where: { companyId: company.id },
          orderBy: { date: "asc" },
          take: 500,
        });
      } else {
        console.log(`Yahoo returned no data for ${ticker}`);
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

    if (!analysis) {
      return NextResponse.json({
        error: `Not enough valid price history (have ${ohlcv.length} bars, need ~20+).`,
        company: { ticker: company.ticker, name: company.name },
        barCount: ohlcv.length,
      }, { status: 200 });
    }

    return NextResponse.json({
      company: {
        ticker: company.ticker,
        name: company.name,
        sector: company.sector,
        qualityScore: company.qualityScore,
        qualityClass: company.qualityClass,
        qualityNotes: "Score is a transparent rule-based model (revenue growth, margins, cash flow, debt, size). Full component breakdown coming in next update.",
      },
      analysis,
      recentPrices: ohlcv.slice(-20).map(p => ({
        date: p.date.toISOString().slice(0, 10),
        open: +p.open.toFixed(2),
        high: +p.high.toFixed(2),
        low: +p.low.toFixed(2),
        close: +p.close.toFixed(2),
        volume: p.volume,
      })),
      dataSource: "Yahoo Finance daily bars (delayed) + SEC EDGAR fundamentals",
      asOf: new Date().toISOString(),
      candleNote: "All bars are completed daily candles. Intraday data is not used.",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load analysis" }, { status: 500 });
  }
}
