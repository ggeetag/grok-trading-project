/**
 * Fundamental quality scoring.
 * Returns a 0–100 score and classification.
 * This is a transparent, rule-based model — not a black box.
 */

export interface FundamentalInputs {
  revenueGrowth?: number | null;      // YoY %
  earningsGrowth?: number | null;     // YoY %
  profitMargin?: number | null;       // net margin %
  operatingCashFlowPositive?: boolean;
  debtToEquity?: number | null;
  roe?: number | null;
  peRatio?: number | null;
  marketCap?: number | null;          // USD
}

export interface QualityResult {
  score: number;
  classification: "strong" | "strong_overvalued" | "deteriorating" | "weak";
  reasons: string[];
}

export function scoreFundamentals(input: FundamentalInputs): QualityResult {
  let score = 50; // neutral baseline
  const reasons: string[] = [];

  // Revenue growth
  if (input.revenueGrowth != null) {
    if (input.revenueGrowth > 15) { score += 15; reasons.push(`Strong revenue growth (${input.revenueGrowth.toFixed(1)}%)`); }
    else if (input.revenueGrowth > 5) { score += 8; reasons.push(`Moderate revenue growth`); }
    else if (input.revenueGrowth < 0) { score -= 15; reasons.push(`Declining revenue`); }
  }

  // Profitability
  if (input.profitMargin != null) {
    if (input.profitMargin > 15) { score += 12; reasons.push(`Healthy profit margin`); }
    else if (input.profitMargin < 0) { score -= 10; reasons.push(`Unprofitable`); }
  }

  // Cash flow
  if (input.operatingCashFlowPositive === true) {
    score += 10;
    reasons.push("Positive operating cash flow");
  } else if (input.operatingCashFlowPositive === false) {
    score -= 8;
    reasons.push("Negative operating cash flow");
  }

  // Balance sheet
  if (input.debtToEquity != null) {
    if (input.debtToEquity < 0.5) { score += 8; reasons.push("Conservative debt levels"); }
    else if (input.debtToEquity > 2) { score -= 10; reasons.push("Elevated leverage"); }
  }

  // ROE
  if (input.roe != null && input.roe > 15) {
    score += 6;
    reasons.push("Strong return on equity");
  }

  // Valuation (penalty if extremely high)
  if (input.peRatio != null && input.peRatio > 80) {
    score -= 8;
    reasons.push("Very high valuation");
  }

  // Size filter – avoid tiny / speculative
  if (input.marketCap != null && input.marketCap < 2_000_000_000) {
    score -= 20;
    reasons.push("Small market cap – higher speculative risk");
  }

  score = Math.max(0, Math.min(100, score));

  let classification: QualityResult["classification"] = "weak";
  if (score >= 70 && (input.peRatio == null || input.peRatio < 60)) classification = "strong";
  else if (score >= 70) classification = "strong_overvalued";
  else if (score >= 45) classification = "deteriorating";
  else classification = "weak";

  return { score, classification, reasons };
}
