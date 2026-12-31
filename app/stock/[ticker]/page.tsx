"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

export default function StockDetailPage() {
  const params = useParams();
  const ticker = (params.ticker as string)?.toUpperCase();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ticker) return;
    fetch(`/api/stock/${ticker}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => setError("Failed to load"))
      .finally(() => setLoading(false));
  }, [ticker]);

  if (loading) return <p className="p-8">Loading analysis for {ticker}…</p>;
  if (error) return <p className="p-8 text-red-600">{error}</p>;
  if (!data) return null;

  const t = data.technicals;
  const r = data.recommendation;
  const c = data.company;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/" className="text-blue-600 text-sm">← Back</Link>
        <h1 className="text-2xl font-bold">{c.ticker} – {c.name}</h1>
        <span className={`px-2 py-1 rounded text-sm font-medium ${
          r.signal === "BUY" ? "bg-green-600 text-white" :
          r.signal === "WATCH" ? "bg-yellow-500 text-white" : "bg-red-500 text-white"
        }`}>{r.signal}</span>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card title="Current Price" value={t?.currentPrice?.toFixed(2) ?? "—"} sub={t?.timestamp ? new Date(t.timestamp).toLocaleDateString() : ""} />
        <Card title="Quality" value={`${c.qualityScore ?? "—"} (${c.qualityClass ?? ""})`} />
        <Card title="Trend" value={t?.trend ?? "—"} />
      </div>

      <section className="border rounded-lg p-4 bg-white">
        <h2 className="font-semibold mb-3">Technical Indicators</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <Stat label="SMA 20" value={t?.sma20?.toFixed(2)} />
          <Stat label="SMA 50" value={t?.sma50?.toFixed(2)} />
          <Stat label="SMA 100" value={t?.sma100?.toFixed(2)} />
          <Stat label="SMA 200" value={t?.sma200?.toFixed(2)} />
          <Stat label="RSI (14)" value={t?.rsi14?.toFixed(1)} />
          <Stat label="MACD" value={t?.macd?.toFixed(2)} />
          <Stat label="ATR (14)" value={t?.atr14?.toFixed(2)} />
          <Stat label="RVOL" value={t?.relativeVolume?.toFixed(2)} />
          <Stat label="BB Upper" value={t?.bbUpper?.toFixed(2)} />
          <Stat label="BB Lower" value={t?.bbLower?.toFixed(2)} />
          <Stat label="20d High" value={t?.recentHigh20?.toFixed(2)} />
          <Stat label="20d Low" value={t?.recentLow20?.toFixed(2)} />
        </div>
      </section>

      <section className="border rounded-lg p-4 bg-white">
        <h2 className="font-semibold mb-3">Swing Setup</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
          <Stat label="Entry Zone" value={r.entryZoneLow && r.entryZoneHigh ? `${r.entryZoneLow.toFixed(2)} – ${r.entryZoneHigh.toFixed(2)}` : "—"} />
          <Stat label="Stop Loss" value={r.stopLoss?.toFixed(2)} />
          <Stat label="Target 1" value={r.target1?.toFixed(2)} />
          <Stat label="Target 2" value={r.target2?.toFixed(2)} />
          <Stat label="Risk/Reward" value={r.riskReward ?? "—"} />
          <Stat label="Support" value={t?.supportLevels?.slice(0, 2).join(", ") || "—"} />
          <Stat label="Resistance" value={t?.resistanceLevels?.slice(0, 2).join(", ") || "—"} />
        </div>
        <p className="mt-4 text-sm text-slate-700">{r.reasoning}</p>
      </section>

      <section className="border rounded-lg p-4 bg-white">
        <h2 className="font-semibold mb-3">Recent Price History (last 120 days)</h2>
        <div className="overflow-x-auto text-xs">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b">
                <th className="py-1">Date</th>
                <th>Open</th>
                <th>High</th>
                <th>Low</th>
                <th>Close</th>
                <th>Volume</th>
              </tr>
            </thead>
            <tbody>
              {data.prices.slice(-15).reverse().map((p: any) => (
                <tr key={p.date} className="border-b">
                  <td className="py-1">{p.date}</td>
                  <td>{p.open?.toFixed(2)}</td>
                  <td>{p.high?.toFixed(2)}</td>
                  <td>{p.low?.toFixed(2)}</td>
                  <td>{p.close?.toFixed(2)}</td>
                  <td>{(p.volume / 1e6).toFixed(2)}M</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-xs text-slate-500">
        Data source: {data.dataSource} · As of {new Date(data.asOf).toLocaleString()} · Delayed data
      </p>
    </div>
  );
}

function Card({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="border rounded-lg p-4 bg-white">
      <div className="text-xs text-slate-500">{title}</div>
      <div className="text-xl font-semibold mt-1">{value}</div>
      {sub && <div className="text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div>
      <div className="text-slate-500">{label}</div>
      <div className="font-medium">{value ?? "—"}</div>
    </div>
  );
}
