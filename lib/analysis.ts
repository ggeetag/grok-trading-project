/**
 * Improved technical analysis and setup classification.
 * All calculations are local and transparent.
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
  const trs = [];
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

function findLevels(data: OHLCV[], lookback = 80): { support: number[]; resistance: number[] } {
  if (data.length < 20) return { support: [], resistance: [] };
  const recent = data.slice(-lookback);
  const price = recent[recent.length - 1].close;
  const pivotsHigh: number[] = [];
  const pivotsLow: number[] = [];

  for (let i = 2; i < recent.length - 2; i++) {
    if (recent[i].high > recent[i - 1].high && recent[i].high > recent[i - 2].high &&
        recent[i].high > recent[i + 1].high && recent[i].high > recent[i + 2].high) {
      pivotsHigh.push(recent[i].high);
    }
    if (recent[i].low < recent[i - 1].low && recent[i].low < recent[i - 2].low &&
        recent[i].low < recent[i + 1].low && recent[i].low < recent[i + 2].low) {
      pivotsLow.push(recent[i].low);
    }
  }

  const resistance = [...new Set(pivotsHigh.filter(h => h > price * 1.005).map(h => +h.toFixed(2)))]
    .sort((a, b) => a - b).slice(0, 3);
  const support = [...new Set(pivotsLow.filter(l => l < price * 0.995).map(l => +l.toFixed(2)))]
    .sort((a, b) => b - a).slice(0, 3);

  return { support, resistance };
}

export function fullAnalysis(data: OHLCV[]): FullAnalysis | null {
  if (!data || data.length < 30) return null;
  try {
    const sorted = [...data].sort((a, b) => a.date.getTime() - b.date.getTime());
    const closes = sorted.map(d => d.close).filter(v => v != null && !isNaN(v));
    const vols = sorted.map(d => d.volume).filter(v => v != null && !isNaN(v));
    if (closes.length < 30) return null;

    const last = sorted[sorted.length - 1];
    const price = last.close;
    if (!price || isNaN(price)) return null;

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
    const rvol = avgVol20 ? last.volume / avgVol20 : null;
    const { support, resistance } = findLevels(sorted);

    let trend: FullAnalysis["trend"] = "neutral";
    if (sma50 && sma200 && price > sma50 && sma50 > sma200) trend = "bullish";
    else if (sma50 && sma200 && price < sma50 && sma50 < sma200) trend = "bearish";

    const notes: string[] = [];
    if (rvol != null) notes.push(`RVOL = latest volume / 20-day average volume = ${rvol.toFixed(2)}`);
    if (resistance.length === 0) notes.push("No clear swing-high resistance found above current price in the lookback window.");
    if (support.length === 0) notes.push("No clear swing-low support found below current price in the lookback window.");

    const setups: Setup[] = [];

    if (support.length && atr14 && rsi14 != null && rsi14 < 45 && trend !== "bearish") {
      const entry = support[0];
      const stop = Math.min(...support) - atr14 * 0.5;
      const t1 = resistance[0] ?? price * 1.05;
      const t2 = resistance[1] ?? price * 1.10;
      const rr1 = (t1 - entry) / (entry - stop);
      setups.push({
        type: "pullback",
        signal: rr1 >= 1.5 ? "BUY" : "WATCH",
        entryLow: entry * 0.995,
        entryHigh: entry * 1.01,
        stop,
        target1: t1,
        target2: t2,
        rr1: +rr1.toFixed(2),
        rr2: +((t2 - entry) / (entry - stop)).toFixed(2),
        reasoning: `Potential pullback toward support ${entry.toFixed(2)}. RSI ${rsi14.toFixed(1)}. Stop placed ~0.5 ATR below nearest support.`,
        invalidation: `Close below ${stop.toFixed(2)} or failure to hold support.`,
      });
    }

    if (resistance.length && rvol != null && rvol > 1.3 && price > (resistance[0] * 0.99)) {
      const entry = resistance[0];
      const stop = entry - (atr14 ?? price * 0.03);
      const t1 = entry * 1.06;
      const t2 = entry * 1.12;
      const rr1 = (t1 - entry) / (entry - stop);
      setups.push({
        type: "breakout",
        signal: rr1 >= 1.5 && rvol > 1.5 ? "BUY" : "WATCH",
        entryLow: entry,
        entryHigh: entry * 1.015,
        stop,
        target1: t1,
        target2: t2,
        rr1: +rr1.toFixed(2),
        rr2: +((t2 - entry) / (entry - stop)).toFixed(2),
        reasoning: `Price approaching/breaking resistance ${entry.toFixed(2)} with elevated volume (RVOL ${rvol.toFixed(2)}).`,
        invalidation: `Failure to hold above ${entry.toFixed(2)} on volume.`,
      });
    }

    if (setups.length === 0) {
      setups.push({
        type: "none",
        signal: trend === "bearish" || (rsi14 != null && rsi14 > 70) ? "AVOID" : "WATCH",
        entryLow: null,
        entryHigh: null,
        stop: null,
        target1: null,
        target2: null,
        rr1: null,
        rr2: null,
        reasoning: "No high-quality pullback or breakout setup identified with current rules.",
        invalidation: "N/A – no active setup.",
      });
    }

    return {
      currentPrice: price,
      asOf: last.date,
      sma20, sma50, sma100, sma200,
      rsi14, macd, atr14,
      avgVolume20, rvol,
      bbUpper: sma20 && atr14 ? sma20 + 2 * (atr14 * 0.8) : null,
      bbLower: sma20 && atr14 ? sma20 - 2 * (atr14 * 0.8) : null,
      support, resistance, trend, setups, notes,
    };
  } catch (err) {
    console.error("fullAnalysis error:", err);
    return null;
  }
}
