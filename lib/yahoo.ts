import axios from "axios";

/**
 * Free historical daily prices from Yahoo Finance chart endpoint.
 * No API key required. Used as fallback when Finnhub candles are blocked.
 */
export async function fetchYahooDailyCandles(ticker: string, days = 200): Promise<{
  t: number[];
  o: number[];
  h: number[];
  l: number[];
  c: number[];
  v: number[];
} | null> {
  try {
    const period2 = Math.floor(Date.now() / 1000);
    const period1 = period2 - days * 24 * 60 * 60;
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?period1=${period1}&period2=${period2}&interval=1d&events=history`;

    const res = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; GrokTradingResearch/1.0)",
      },
    });

    const result = res.data?.chart?.result?.[0];
    if (!result?.timestamp || !result.indicators?.quote?.[0]) return null;

    const quote = result.indicators.quote[0];
    return {
      t: result.timestamp,
      o: quote.open,
      h: quote.high,
      l: quote.low,
      c: quote.close,
      v: quote.volume,
    };
  } catch (error) {
    console.error(`Yahoo candles failed for ${ticker}:`, error);
    return null;
  }
}
