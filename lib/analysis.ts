/**
 * Robust technical analysis. Always returns a result if there is any data.
 */

export interface OHLCV {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Setup {
  type: "pullback" | "breakout" | "momentum" | "none";
  signal: "BUY" | "WATCH" | "AVOID";
  entryLow: number | null;
  entryHigh: number | null;
  stop: number | null;
  target1: number | null;
  target2: number | null;
  rr1: number | null;
  rr2: number | null;
  reasoning: string;
  invalidation: string;
}

export interface FullAnalysis {
  currentPrice: number;
  asOf: Date;
  sma20: number | null;
  sma50: number | null;
  sma100: number | null;
  sma200: number | null;
  rsi14: number | null;
  macd: number | null;
  atr14: number | null;
  avgVolume20: number | null;
  rvol: number | null;
  bbUpper: number | null;
  bbLower: number | null;
  support: number[];
  resistance: number[];
  trend: "bullish" | "bearish" | "neutral";
  setups: Setup[];
  notes: string[];
}

function sma(vals: number[], p: number): number | null {
  if (vals.length < p) return null;
  return vals.slice(-p).reduce((a, b) => a + b, 0) / p;
}

function rsi(closes: number[], p = 14): number | null {
  if (closes.length < p + 1) return null;
  let g = 0, l = 0;
  for (let i = closes.length - p; i < closes.length; i++) {
    const ch = closes[i] - closes[i - 1];
    if (ch > 0) g += ch; else l -= ch;
  }
  if (l === 0) return 100;
  return 100 - 100 / (1 + g / l);
}

function ema(vals: number[], p: number): number | null {
  if (vals.length < p) return null;
  const k = 2 / (p + 1);
  let e = vals.slice(0, p).reduce((a, b) => a + b, 0) / p;
  for (let i = p; i < vals.length; i++) e = vals[i] * k + e * (1 - k);
  return e;
}

function atr(data: OHLCV[], p = 14): number | null {
  if (data.length < p + 1) return null;
  const trs: number[] = [];
  for (let i = 1; i < data.length; i++) {
    const tr = Math.max(
      data[i].high - data[i].low,
      Math.abs(data[i].high - data[i - 1].close),
      Math.abs(data[i].low - data[i - 1].close)
    );
    trs.push(tr);
  }
  return sma(trs, p);
}

function findLevels(data: OHLCV[]): { support: number[]; resistance: number[] } {
  if (data.length < 10) return { support: [], resistance: [] };
  const price = data[data.length - 1].close;
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = 2; i < data.length - 2; i++) {
    if (data[i].high > data[i-1].high && data[i].high > data[i-2].high && data[i].high > data[i+1].high && data[i].high > data[i+2].high) {
      highs.push(data[i].high);
    }
    if (data[i].low < data[i-1].low && data[i].low < data[i-2].low && data[i].low < data[i+1].low && data[i].low < data[i+2].low) {
      lows.push(data[i].low);
    }
  }
  const resistance = [...new Set(highs.filter(h => h > price * 1.003).map(h => +h.toFixed(2)))].sort((a,b)=>a-b).slice(0,3);
  const support = [...new Set(lows.filter(l => l < price * 0.997).map(l => +l.toFixed(2)))].sort((a,b)=>b-a).slice(0,3);
  return { support, resistance };
}

export function fullAnalysis(data: OHLCV[]): FullAnalysis {
  const empty: FullAnalysis = {
    currentPrice: 0, asOf: new Date(),
    sma20: null, sma50: null, sma100: null, sma200: null,
    rsi14: null, macd: null, atr14: null, avgVolume20: null, rvol: null,
    bbUpper: null, bbLower: null, support: [], resistance: [],
    trend: "neutral",
    setups: [{ type: "none", signal: "WATCH", entryLow: null, entryHigh: null, stop: null, target1: null, target2: null, rr1: null, rr2: null, reasoning: "No data", invalidation: "N/A" }],
    notes: [],
  };

  if (!data || data.length === 0) return empty;

  try {
    const sorted = data
      .filter(d => d && d.close != null && !isNaN(Number(d.close)))
      .map(d => ({ ...d, close: Number(d.close), high: Number(d.high) || Number(d.close), low: Number(d.low) || Number(d.close), open: Number(d.open) || Number(d.close), volume: Number(d.volume) || 0, date: new Date(d.date) }))
      .filter(d => !isNaN(d.date.getTime()))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (sorted.length < 5) {
      empty.notes = [`Only ${sorted.length} valid bars`];
      empty.setups[0].reasoning = `Insufficient valid bars (${sorted.length})`;
      return empty;
    }

    const closes = sorted.map(d => d.close);
    const vols = sorted.map(d => d.volume);
    const last = sorted[sorted.length - 1];
    const price = last.close;

    const sma20 = sma(closes, 20);
    const sma50 = sma(closes, 50);
    const sma100 = sma(closes, 100);
    const sma200 = sma(closes, 200);
    const rsi14 = rsi(closes);
    const ema12 = ema(closes, 12);
    const ema26 = ema(closes, 26);
    const macd = ema12 != null && ema26 != null ? ema12 - ema26 : null;
    const atr14 = atr(sorted);
    const avgVol20 = sma(vols, 20);
    const rvol = avgVol20 && avgVol20 > 0 ? last.volume / avgVol20 : null;
    const { support, resistance } = findLevels(sorted);

    let trend: FullAnalysis["trend"] = "neutral";
    if (sma50 && sma200 && price > sma50 && sma50 > sma200) trend = "bullish";
    else if (sma50 && sma200 && price < sma50 && sma50 < sma200) trend = "bearish";

    const notes = [`Processed ${sorted.length} bars`];
    if (rvol != null) notes.push(`RVOL ${rvol.toFixed(2)}`);
    if (resistance.length === 0) notes.push("No resistance above price");
    if (support.length === 0) notes.push("No support below price");

    const setups: Setup[] = [{
      type: "none",
      signal: trend === "bearish" ? "AVOID" : "WATCH",
      entryLow: null, entryHigh: null, stop: null, target1: null, target2: null, rr1: null, rr2: null,
      reasoning: "Analysis complete. Check indicators and levels.",
      invalidation: "N/A",
    }];

    return {
      currentPrice: price,
      asOf: last.date,
      sma20, sma50, sma100, sma200,
      rsi14, macd, atr14, avgVolume20, rvol,
      bbUpper: sma20 && atr14 ? sma20 + atr14 * 1.6 : null,
      bbLower: sma20 && atr14 ? sma20 - atr14 * 1.6 : null,
      support, resistance, trend, setups, notes,
    };
  } catch (err: any) {
    empty.setups[0].reasoning = `Error: ${err?.message || String(err)}`;
    empty.notes = ["Crashed — see reasoning"];
    return empty;
  }
}
