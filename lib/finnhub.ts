import axios from "axios";

const FINNHUB_BASE = "https://finnhub.io/api/v1";

export async function fetchQuote(ticker: string): Promise<any | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) {
    console.warn("FINNHUB_API_KEY not set");
    return null;
  }
  try {
    const res = await axios.get(`${FINNHUB_BASE}/quote`, {
      params: { symbol: ticker, token: key },
    });
    return res.data;
  } catch (error) {
    console.error(`Finnhub quote failed for ${ticker}:`, error);
    return null;
  }
}

export async function fetchDailyCandles(
  ticker: string,
  from: number,
  to: number
): Promise<any | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return null;
  try {
    const res = await axios.get(`${FINNHUB_BASE}/stock/candle`, {
      params: {
        symbol: ticker,
        resolution: "D",
        from,
        to,
        token: key,
      },
    });
    return res.data;
  } catch (error) {
    console.error(`Finnhub candles failed for ${ticker}:`, error);
    return null;
  }
}

export async function fetchCompanyProfile(ticker: string): Promise<any | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return null;
  try {
    const res = await axios.get(`${FINNHUB_BASE}/stock/profile2`, {
      params: { symbol: ticker, token: key },
    });
    return res.data;
  } catch (error) {
    console.error(`Finnhub profile failed for ${ticker}:`, error);
    return null;
  }
}
