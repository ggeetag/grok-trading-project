"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Company {
  ticker: string;
  name: string;
  sector: string | null;
  qualityScore: number | null;
  qualityClass: string | null;
  marketCap: number | null;
  lastUpdated: string;
  currentPrice: number | null;
  signal: "BUY" | "WATCH" | "AVOID";
  reasoning: string;
  targetPrice: number | null;
  stopLoss: number | null;
}

export default function HomePage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [screening, setScreening] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadCompanies();
  }, []);

  async function loadCompanies() {
    setLoading(true);
    try {
      const res = await fetch("/api/companies");
      const data = await res.json();
      setCompanies(Array.isArray(data) ? data : []);
    } catch {
      setCompanies([]);
    }
    setLoading(false);
  }

  async function runScreen() {
    setScreening(true);
    setMessage("Screening TSLA, NVDA, PLTR, AAPL, MSFT… (may take 30–60s)");
    try {
      const res = await fetch("/api/screen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickers: ["TSLA", "NVDA", "PLTR", "AAPL", "MSFT"] }),
      });
      const data = await res.json();
      setMessage(`Done. Screened ${data.results?.length ?? 0} tickers.`);
      await loadCompanies();
    } catch (e) {
      setMessage("Screening failed – check server logs and API keys.");
    }
    setScreening(false);
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-1">Market Overview</h2>
        <p className="text-slate-600 text-sm">
          Research and paper-trading system. No real trades are executed. Click any ticker for full analysis.
        </p>
      </section>

      <section className="flex gap-3 items-center">
        <button
          onClick={runScreen}
          disabled={screening}
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium disabled:opacity-50"
        >
          {screening ? "Screening…" : "Screen Core Tickers"}
        </button>
        <span className="text-sm text-slate-500">{message}</span>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3">Screened Companies</h3>
        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : companies.length === 0 ? (
          <p className="text-sm text-slate-500">
            No companies yet. Click “Screen Core Tickers” after setting FINNHUB_API_KEY and DATABASE_URL.
          </p>
        ) : (
          <div className="border rounded-lg overflow-hidden bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-4 py-2">Ticker</th>
                  <th className="px-4 py-2">Name</th>
                  <th className="px-4 py-2">Quality</th>
                  <th className="px-4 py-2">Class</th>
                  <th className="px-4 py-2">Signal</th>
                  <th className="px-4 py-2">Reason</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c.ticker} className="border-t">
                    <td className="px-4 py-2 font-medium">
                      <Link href={`/stock/${c.ticker}`} className="text-blue-600 hover:underline">
                        {c.ticker}
                      </Link>
                    </td>
                    <td className="px-4 py-2">{c.name}</td>
                    <td className="px-4 py-2">{c.qualityScore?.toFixed(0) ?? "—"}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded text-xs ${
                        c.qualityClass === "strong" ? "bg-green-100 text-green-800" :
                        c.qualityClass === "strong_overvalued" ? "bg-yellow-100 text-yellow-800" :
                        c.qualityClass === "deteriorating" ? "bg-orange-100 text-orange-800" :
                        "bg-slate-100 text-slate-600"
                      }`}>
                        {c.qualityClass ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        c.signal === "BUY" ? "bg-green-600 text-white" :
                        c.signal === "WATCH" ? "bg-yellow-500 text-white" :
                        "bg-red-500 text-white"
                      }`}>
                        {c.signal}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-slate-600 text-xs max-w-xs">{c.reasoning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
