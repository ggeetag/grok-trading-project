/**
 * Simple technical indicators calculated from close prices.
 * All calculations are local — no external API required.
 */

export function sma(values: number[], period: number): number | null {
  if (values.length < period) return null;
  const slice = values.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

export function rsi(values: number[], period = 14): number | null {
  if (values.length < period + 1) return null;
  let gains = 0;
  let losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    if (change > 0) gains += change;
    else losses -= change;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function ema(values: number[], period: number): number | null {
  if (values.length < period) return null;
  const k = 2 / (period + 1);
  let emaVal = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < values.length; i++) {
    emaVal = values[i] * k + emaVal * (1 - k);
  }
  return emaVal;
}

export function macd(values: number[]): { macd: number | null; signal: number | null; histogram: number | null } {
  const ema12 = ema(values, 12);
  const ema26 = ema(values, 26);
  if (ema12 == null || ema26 == null) return { macd: null, signal: null, histogram: null };
  const macdLine = ema12 - ema26;
  // Approximate signal as 9-period EMA of recent MACD (simplified)
  return { macd: macdLine, signal: null, histogram: null };
}

export interface TechnicalSnapshot {
  price: number;
  sma20: number | null;
  sma50: number | null;
  sma100: number | null;
  sma200: number | null;
  rsi14: number | null;
  aboveSma50: boolean;
  aboveSma200: boolean;
}

export function computeTechnicals(closes: number[]): TechnicalSnapshot | null {
  if (closes.length < 20) return null;
  const price = closes[closes.length - 1];
  return {
    price,
    sma20: sma(closes, 20),
    sma50: sma(closes, 50),
    sma100: sma(closes, 100),
    sma200: sma(closes, 200),
    rsi14: rsi(closes, 14),
    aboveSma50: sma(closes, 50) != null ? price > sma(closes, 50)! : false,
    aboveSma200: sma(closes, 200) != null ? price > sma(closes, 200)! : false,
  };
}
