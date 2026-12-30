import axios from "axios";

const EDGAR_BASE = "https://data.sec.gov";
const USER_AGENT = "GrokTradingResearch/1.0 (contact@example.com)";

export interface EdgarCompanyFacts {
  ticker: string;
  cik: string;
  entityName: string;
  facts: any;
}

/**
 * Fetch company facts from SEC EDGAR (free, no API key).
 * Rate limit: ~10 requests/second. Identify yourself in User-Agent.
 */
export async function fetchEdgarCompanyFacts(ticker: string): Promise<any | null> {
  try {
    // First resolve CIK from ticker
    const tickersRes = await axios.get(
      `${EDGAR_BASE}/files/company_tickers.json`,
      { headers: { "User-Agent": USER_AGENT } }
    );
    const tickers = tickersRes.data;
    let cik: string | null = null;
    let name: string | null = null;

    for (const key of Object.keys(tickers)) {
      if (tickers[key].ticker === ticker.toUpperCase()) {
        cik = String(tickers[key].cik_str).padStart(10, "0");
        name = tickers[key].title;
        break;
      }
    }

    if (!cik) return null;

    const factsRes = await axios.get(
      `${EDGAR_BASE}/api/xbrl/companyfacts/CIK${cik}.json`,
      { headers: { "User-Agent": USER_AGENT } }
    );

    return {
      ticker: ticker.toUpperCase(),
      cik,
      entityName: name,
      facts: factsRes.data,
    };
  } catch (error) {
    console.error(`EDGAR fetch failed for ${ticker}:`, error);
    return null;
  }
}

/**
 * Extract recent annual revenue and net income from company facts.
 * Returns simplified metrics for scoring.
 */
export function extractKeyMetrics(facts: any) {
  const usGaap = facts?.facts?.["us-gaap"] || {};
  const revenue = extractLatestValue(usGaap.Revenues || usGaap.RevenueFromContractWithCustomerExcludingAssessedTax);
  const netIncome = extractLatestValue(usGaap.NetIncomeLoss);
  const operatingCashFlow = extractLatestValue(usGaap.NetCashProvidedByUsedInOperatingActivities);
  const totalAssets = extractLatestValue(usGaap.Assets);
  const totalLiabilities = extractLatestValue(usGaap.Liabilities);
  const equity = extractLatestValue(usGaap.StockholdersEquity);

  return {
    revenue,
    netIncome,
    operatingCashFlow,
    totalAssets,
    totalLiabilities,
    equity,
  };
}

function extractLatestValue(concept: any): number | null {
  if (!concept?.units) return null;
  const unit = concept.units.USD || concept.units.USD_shares || Object.values(concept.units)[0];
  if (!Array.isArray(unit) || unit.length === 0) return null;
  // Prefer annual (form 10-K) most recent
  const annual = unit.filter((d: any) => d.form === "10-K").sort((a: any, b: any) => b.end.localeCompare(a.end));
  if (annual.length > 0) return annual[0].val;
  const quarterly = unit.sort((a: any, b: any) => b.end.localeCompare(a.end));
  return quarterly[0]?.val ?? null;
}
