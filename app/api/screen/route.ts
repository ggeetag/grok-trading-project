import { NextResponse } from "next/server";
import { screenTicker, screenMany } from "@/lib/screen";

/**
 * POST /api/screen
 * Body: { ticker: "NVDA" } or { tickers: ["TSLA","NVDA","PLTR"] }
 *
 * Pulls real EDGAR + Finnhub data, scores quality, stores results.
 * Requires FINNHUB_API_KEY and DATABASE_URL in environment.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body.tickers && Array.isArray(body.tickers)) {
      const results = await screenMany(body.tickers);
      return NextResponse.json({ results });
    }
    if (body.ticker) {
      const result = await screenTicker(body.ticker);
      return NextResponse.json(result);
    }
    return NextResponse.json({ error: "Provide ticker or tickers" }, { status: 400 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Screening failed" }, { status: 500 });
  }
}
