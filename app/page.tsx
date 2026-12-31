"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function HomePage() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/companies")
      .then(r => r.json())
      .then(d => setCompanies(Array.isArray(d) ? d : d.companies || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Swing Trading Opportunities</h1>
        <p className="text-sm text-slate-600 mt-1">
          Research and paper-trading system. No real trades. Click any ticker for the full plan.
        </p>
      </div>

      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="overflow-x-auto border rounded-lg bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr className="text-left">
                <th className="p-3">Ticker</th>
                <th className="p-3">Price</th>
                <th className="p-3">Signal</th>
                <th className="p-3">Buy Zone</th>
                <th className="p-3">Support</th>
                <th className="p-3">Stop</th>
                <th className="p-3">Target 1</th>
                <th className="p-3">Target 2</th>
                <th className="p-3">R/R</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c: any) => {
                const s = c.analysis?.setups?.[0];
                return (
                  <tr key={c.ticker} className="border-t hover:bg-slate-50">
                    <td className="p-3 font-medium">
                      <Link href={`/stock/${c.ticker}`} className="text-blue-600">{c.ticker}</Link>
                    </td>
                    <td className="p-3">{c.analysis?.currentPrice?.toFixed(2) ?? "—"}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        s?.signal?.includes("BUY") ? "bg-green-600 text-white" :
                        s?.signal === "AVOID" ? "bg-red-500 text-white" : "bg-yellow-500 text-white"
                      }`}>{s?.signal ?? "—"}</span>
                    </td>
                    <td className="p-3">{s?.entryLow && s?.entryHigh ? `${s.entryLow}–${s.entryHigh}` : "—"}</td>
                    <td className="p-3">{c.analysis?.support?.[0] ?? "—"}</td>
                    <td className="p-3">{s?.stop ?? "—"}</td>
                    <td className="p-3">{s?.target1 ?? "—"}</td>
                    <td className="p-3">{s?.target2 ?? "—"}</td>
                    <td className="p-3">{s?.rr1 ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
