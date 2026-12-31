/**
 * Practical swing-trade analysis.
 * Always returns a usable result. No silent nulls.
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
  type: "buy_now" | "buy_pullback" | "buy_breakout" | "wait" | "avoid";
  signal: string;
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
  if (!vals || vals.length < p) return null;
  return vals.slice(-p).reduce((a, b) => a + b, 0) / p;
}

function rsi(closes: number[], p = 14): number | null {
  if (closes.length < p + 1) return null;
  let g = 0, l = 0;
  for (let i = closes.length - p; i < closes.length; i++) {
    const ch = closes[i] - closes[i - 1];
    if (ch > 0) g += ch;
    else l -= ch;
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
    trs.push(Math.max(
      data[i].high - data[i].low,
      Math.abs(data[i].high - data[i - 1].close),
      Math.abs(data[i].low - data[i - 1].close)
    ));
  }
  return sma(trs, p);
}

function findLevels(data: OHLCV[]): { support: number[]; resistance: number[] } {
  if (data.length < 15) return { support: [], resistance: [] };
  const price = data[data.length - 1].close;
  const highs: number[] = [];
  const lows: number[] = [];

  for (let i = 2; i < data.length - 2; i++) {
    if (data[i].high > data[i - 1].high && data[i].high > data[i - 2].high &&
        data[i].high > data[i + 1].high && data[i].high > data[i + 2].high) {
      highs.push(data[i].high);
    }
    if (data[i].low < data[i - 1].low && data[i].low < data[i - 2].low &&
        data[i].low < data[i + 1].low && data[i].low < data[i + 2].low) {
      lows.push(data[i].low);
    }
  }

  const recent = data.slice(-20);
  const recentHigh = Math.max(...recent.map(d => d.high));
  const recentLow = Math.min(...recent.map(d => d.low));
  if (recentHigh > price) highs.push(recentHigh);
  if (recentLow < price) lows.push(recentLow);

  const resistance = [...new Set(highs.filter(h => h > price * 1.002).map(h => +h.toFixed(2)))]
    .sort((a, b) => a - b).slice(0, 3);
  const support = [...new Set(lows.filter(l => l < price * 0.998).map(l => +l.toFixed(2)))]
    .sort((a, b) => b - a).slice(0, 3);

  return { support, resistance };
}

export function fullAnalysis(data: OHLCV[]): FullAnalysis {
  const empty: FullAnalysis = {
    currentPrice: 0, asOf: new Date(),
    sma20: null, sma50: null, sma100: null, sma200: null,
    rsi14: null, macd: null, atr14: null,
    avgVolume20: null, rvol: null,
    bbUpper: null, bbLower: null,
    support: [], resistance: [],
    trend: "neutral",
    setups: [{
      type: "wait", signal: "WAIT",
      entryLow: null, entryHigh: null, stop: null, target1: null, target2: null, rr1: null, rr2: null,
      reasoning: "No usable price data.", invalidation: "N/A",
    }],
    notes: ["No data"],
  };

  if (!data || data.length === 0) return empty;

  try {
    const sorted = data
      .filter(d => d && d.close != null && !isNaN(Number(d.close)))
      .map(d => ({
        date: new Date(d.date),
        open: Number(d.open) || Number(d.close),
        high: Number(d.high) || Number(d.close),
        low: Number(d.low) || Number(d.close),
        close: Number(d.close),
        volume: Number(d.volume) || 0,
      }))
      .filter(d => !isNaN(d.date.getTime()))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    if (sorted.length < 10) {
      empty.notes = [`Only ${sorted.length} valid bars`];
      empty.setups[0].reasoning = `Insufficient history (${sorted.length} bars).`;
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
    const avgVolume20 = sma(vols, 20);
    const rvol = avgVolume20 && avgVolume20 > 0 ? last.volume / avgVolume20 : null;
    const { support, resistance } = findLevels(sorted);

    let trend: FullAnalysis["trend"] = "neutral";
    if (sma50 && sma200 && price > sma50 && sma50 > sma200) trend = "bullish";
    else if (sma50 && sma200 && price < sma50 && sma50 < sma200) trend = "bearish";

    const notes: string[] = [`Processed ${sorted.length} completed daily bars`];
    if (rvol != null) notes.push(`RVOL = latest volume / 20-day avg = ${rvol.toFixed(2)}`);
    if (support.length) notes.push(`Nearest support: ${support[0]} (pivot / recent low)`);
    if (resistance.length) notes.push(`Nearest resistance: ${resistance[0]} (pivot / recent high)`);
    if (!support.length) notes.push("No clear support found below price in recent history.");
    if (!resistance.length) notes.push("No clear resistance found above price in recent history.");

    const setups: Setup[] = [];
    const nearestSupport = support[0] ?? null;
    const nearestResistance = resistance[0] ?? null;
    const stopBase = nearestSupport ?? (sma20 ?? price * 0.95);
    const stop = atr14 ? +(stopBase - atr14 * 0.5).toFixed(2) : +(stopBase * 0.97).toFixed(2);

    if (trend === "bearish" || (rsi14 != null && rsi14 > 75)) {
      setups.push({
        type: "avoid",
        signal: "AVOID",
        entryLow: null, entryHigh: null,
        stop: null, target1: null, target2: null, rr1: null, rr2: null,
        reasoning: trend === "bearish"
          ? "Price is below both 50-day and 200-day moving averages. No swing long."
          : `RSI is elevated (${rsi14?.toFixed(1)}). No chase.`,
        invalidation: "Wait for trend or RSI to improve.",
      });
    } else if (nearestSupport && price <= nearestSupport * 1.015 && rsi14 != null && rsi14 < 55) {
      const entry = nearestSupport;
      const t1 = nearestResistance ?? price * 1.06;
      const t2 = resistance[1] ?? price * 1.12;
      const risk = entry - stop;
      const rr1 = risk > 0 ? +((t1 - entry) / risk).toFixed(2) : null;
      setups.push({
        type: "buy_pullback",
        signal: "BUY ON PULLBACK",
        entryLow: +(entry * 0.995).toFixed(2),
        entryHigh: +(entry * 1.01).toFixed(2),
        stop, target1: +t1.toFixed(2), target2: +t2.toFixed(2),
        rr1, rr2: risk > 0 ? +((t2 - entry) / risk).toFixed(2) : null,
        reasoning: `Price is near support ${entry.toFixed(2)}. RSI ${rsi14.toFixed(1)}. Wait for a test of this level.`,
        invalidation: `Daily close below ${stop}.`,
      });
    } else if (nearestResistance && price >= nearestResistance * 0.99 && rvol != null && rvol > 1.2) {
      const entry = nearestResistance;
      const t1 = +(entry * 1.06).toFixed(2);
      const t2 = +(entry * 1.12).toFixed(2);
      const bStop = atr14 ? +(entry - atr14).toFixed(2) : +(entry * 0.97).toFixed(2);
      const risk = entry - bStop;
      setups.push({
        type: "buy_breakout",
        signal: "BUY ON BREAKOUT",
        entryLow: entry,
        entryHigh: +(entry * 1.015).toFixed(2),
        stop: bStop, target1: t1, target2: t2,
        rr1: risk > 0 ? +((t1 - entry) / risk).toFixed(2) : null,
        rr2: risk > 0 ? +((t2 - entry) / risk).toFixed(2) : null,
        reasoning: `Price testing resistance ${entry.toFixed(2)} with RVOL ${rvol.toFixed(2)}. Wait for a close above on volume.`,
        invalidation: `Failure to hold above ${entry.toFixed(2)}.`,
      });
    } else if (sma20 && price > sma20 && trend !== "bearish" && rsi14 != null && rsi14 < 65) {
      const entry = price;
      const t1 = nearestResistance ?? price * 1.05;
      const t2 = resistance[1] ?? price * 1.10;
      const risk = entry - stop;
      setups.push({
        type: "buy_now",
        signal: risk > 0 && (t1 - entry) / risk >= 1.5 ? "BUY NOW" : "WAIT",
        entryLow: +(price * 0.995).toFixed(2),
        entryHigh: +(price * 1.005).toFixed(2),
        stop, target1: +t1.toFixed(2), target2: +t2.toFixed(2),
        rr1: risk > 0 ? +((t1 - entry) / risk).toFixed(2) : null,
        rr2: risk > 0 ? +((t2 - entry) / risk).toFixed(2) : null,
        reasoning: `Price above 20-day average. Risk/reward from current price is ${(risk > 0 ? ((t1 - entry) / risk).toFixed(2) : "n/a")}.`,
        invalidation: `Close below ${stop}.`,
      });
    } else {
      setups.push({
        type: "wait",
        signal: "WAIT",
        entryLow: nearestSupport ? +(nearestSupport * 0.995).toFixed(2) : null,
        entryHigh: nearestSupport ? +(nearestSupport * 1.01).toFixed(2) : null,
        stop, target1: nearestResistance, target2: resistance[1] ?? null,
        rr1: null, rr2: null,
        reasoning: nearestSupport
          ? `No clear setup. Watch for a pullback toward support ${nearestSupport.toFixed(2)}.`
          : "No clear support or resistance. Wait for structure to develop.",
        invalidation: "N/A — no active trade.",
      });
    }

    return {
      currentPrice: price,
      asOf: last.date,
      sma20, sma50, sma100, sma200,
      rsi14, macd, atr14,
      avgVolume20, rvol,
      bbUpper: sma20 && atr14 ? +(sma20 + atr14 * 1.6).toFixed(2) : null,
      bbLower: sma20 && atr14 ? +(sma20 - atr14 * 1.6).toFixed(2) : null,
      support, resistance, trend, setups, notes,
    };
  } catch (err: any) {
    empty.setups[0].reasoning = `Calculation error: ${err?.message || String(err)}`;
    empty.notes = ["Analysis crashed — see reasoning"];
    return empty;
  }
}
