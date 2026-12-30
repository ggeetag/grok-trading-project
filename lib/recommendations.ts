/**
 * Generate a simple recommendation based on quality + technicals.
 * BUY is only allowed when quality classification is "strong" or "strong_overvalued".
 * This is a transparent rule-based stub – expand later.
 */

export interface RecInput {
  qualityClass: string | null;
  qualityScore: number | null;
  price: number | null;
  rsi14: number | null;
  aboveSma50: boolean;
  aboveSma200: boolean;
}

export interface RecResult {
  signal: "BUY" | "WATCH" | "AVOID";
  reasoning: string;
  targetPrice: number | null;
  stopLoss: number | null;
}

export function generateRecommendation(input: RecInput): RecResult {
  const { qualityClass, qualityScore, price, rsi14, aboveSma50, aboveSma200 } = input;

  if (!qualityClass || qualityScore == null || qualityScore < 45) {
    return {
      signal: "AVOID",
      reasoning: "Fundamental quality is weak or data missing. Technicals ignored.",
      targetPrice: null,
      stopLoss: null,
    };
  }

  if (qualityClass === "weak" || qualityClass === "deteriorating") {
    return {
      signal: "AVOID",
      reasoning: `Quality class is ${qualityClass}. Swing entries blocked.`,
      targetPrice: null,
      stopLoss: null,
    };
  }

  // At this point quality is strong or strong_overvalued
  if (!price || rsi14 == null) {
    return {
      signal: "WATCH",
      reasoning: "Fundamentals pass but technical data incomplete.",
      targetPrice: null,
      stopLoss: null,
    };
  }

  const oversold = rsi14 < 35;
  const bullishStructure = aboveSma50 && aboveSma200;

  if (oversold && bullishStructure) {
    return {
      signal: "BUY",
      reasoning: `Strong fundamentals + RSI oversold (${rsi14.toFixed(1)}) + price above 50/200 SMA. Potential swing entry.`,
      targetPrice: +(price * 1.08).toFixed(2),
      stopLoss: +(price * 0.94).toFixed(2),
    };
  }

  if (bullishStructure) {
    return {
      signal: "WATCH",
      reasoning: "Fundamentals strong and trend intact. Waiting for a better technical entry (RSI not oversold).",
      targetPrice: null,
      stopLoss: null,
    };
  }

  return {
    signal: "WATCH",
    reasoning: "Fundamentals acceptable but technical structure is not clearly bullish.",
    targetPrice: null,
    stopLoss: null,
  };
}
