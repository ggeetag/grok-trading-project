/**
 * Full technical analysis calculations from OHLC data.
 * All local – no external API required once prices are available.
 */

export interface OHLCV {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalAnalysis {
  currentPrice: number;
  timestamp: Date | null;
  sma20: number | null;
  sma50: number | null;
  sma100: number | null;
  sma200: number | null;
  rsi14: number | null;
  macd: number | null;
  macdSignal: number | null;
  macdHistogram: number | null;
  avgVolume20: number | null;
  relativeVolume: number | null;
  atr14: number | null;
  bbUpper: number | null;
  bbMiddle: number | null;
  bbLower: number | null;
  recentHigh20: number | null;
  recentLow20: number | null;
  supportLevels: number[];
  resistanceLevels: number[];
  trend: "bullish" | "bearish" | "neutral";
  volumeTrend: "increasing" | "decreasing" | "normal";
}

function sma(values: number[], period: number): number | null {
  if (values.length < period) return null;
  const slice = values.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function rsi(closes: number[], period = 14): number | null {
  if (closes.length < period + 1) return null;
  let gains = 0, losses = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const ch = closes[i] - closes[i - 1];
    if (ch > 0) gains += ch;
    else losses -= ch;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  return 100 - 100 / (1 + avgGain / avgLoss);
}

function ema(values: number[], period: number): number | null {
  if (values.length < period) return null;
  const k = 2 / (period + 1);
  let val = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < values.length; i++) {
    val = values[i] * k + val * (1 - k);
  }
  return val;
}

function atr(data: OHLCV[], period = 14): number | null {
  if (data.length < period + 1) return null;
  const trs: number[] = [];
  for (let i = 1; i < data.length; i++) {
    const high = data[i].high;
    const low = data[i].low;
    const prevClose = data[i - 1].close;
    const tr = Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose));
    trs.push(tr);
  }
  return sma(trs, period);
}

function bollinger(closes: number[], period = 20, mult = 2): { upper: number | null; middle: number | null; lower: number | null } {
  const middle = sma(closes, period);
  if (middle == null || closes.length < period) return { upper: null, middle: null, lower: null };
  const slice = closes.slice(-period);
  const variance = slice.reduce((sum, v) => sum + Math.pow(v - middle, 2), 0) / period;
  const std = Math.sqrt(variance);
  return { upper: middle + mult * std, middle, lower: middle - mult * std };
}

function findSupportResistance(data: OHLCV[], lookback = 60): { support: number[]; resistance: number[] } {
  if (data.length < 10) return { support: [], resistance: [] };
  const recent = data.slice(-lookback);
  const highs = recent.map(d => d.high);
  const lows = recent.map(d => d.low);
  const price = recent[recent.length - 1].close;

  const supportCandidates = lows.filter(l => l < price * 0.98).sort((a, b) => b - a);
  const resistanceCandidates = highs.filter(h => h > price * 1.02).sort((a, b) => a - b);

  const support = [...new Set(supportCandidates.map(s => Math.round(s * 100) / 100))].slice(0, 3);
  const resistance = [...new Set(resistanceCandidates.map(r => Math.round(r * 100) / 100))].slice(0, 3);

  return { support, resistance };
}

export function analyzeTechnicals(data: OHLCV[]): TechnicalAnalysis | null {
  if (!data.length) return null;
  const sorted = [...data].sort((a, b) => a.date.getTime() - b.date.getTime());
  const closes = sorted.map(d => d.close);
  const volumes = sorted.map(d => d.volume);
  const current = sorted[sorted.length - 1];

  const sma20 = sma(closes, 20);
  const sma50 = sma(closes, 50);
  const sma100 = sma(closes, 100);
  const sma200 = sma(closes, 200);
  const rsi14 = rsi(closes, 14);
  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const macdLine = ema12 != null && ema26 != null ? ema12 - ema26 : null;
  const avgVol20 = sma(volumes, 20);
  const relVol = avgVol20 && current.volume ? current.volume / avgVol20 : null;
  const atr14 = atr(sorted, 14);
  const bb = bollinger(closes, 20);
  const { support, resistance } = findSupportResistance(sorted);

  let trend: TechnicalAnalysis["trend"] = "neutral";
  if (sma50 && sma200 && current.close > sma50 && sma50 > sma200) trend = "bullish";
  else if (sma50 && sma200 && current.close < sma50 && sma50 < sma200) trend = "bearish";

  let volumeTrend: TechnicalAnalysis["volumeTrend"] = "normal";
  if (relVol && relVol > 1.5) volumeTrend = "increasing";
  else if (relVol && relVol < 0.7) volumeTrend = "decreasing";

  return {
    currentPrice: current.close,
    timestamp: current.date,
    sma20,
    sma50,
    sma100,
    sma200,
    rsi14,
    macd: macdLine,
    macdSignal: null,
    macdHistogram: null,
    avgVolume20: avgVol20,
    relativeVolume: relVol,
    atr14,
    bbUpper: bb.upper,
    bbMiddle: bb.middle,
    bbLower: bb.lower,
    recentHigh20: closes.length >= 20 ? Math.max(...closes.slice(-20)) : null,
    recentLow20: closes.length >= 20 ? Math.min(...closes.slice(-20)) : null,
    supportLevels: support,
    resistanceLevels: resistance,
    trend,
    volumeTrend,
  };
}
