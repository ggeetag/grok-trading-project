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
  if (!data?.analysis) return <p className="p-8">No analysis available.</p>;

  const a = data.analysis;
  const c = data.company;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/" className="text-blue-600 text-sm">← Back</Link>
        <h1 className="text-2xl font-bold">{c.ticker} – {c.name}</h1>
      </div>

      <div className="grid md:grid-cols-4 gap-4">
        <Card title="Price" value={a.currentPrice?.toFixed(2)} sub={a.asOf ? new Date(a.asOf).toLocaleDateString() : ""} />
        <Card title="Quality" value={`${c.qualityScore ?? "—"} (${c.qualityClass})`} />
        <Card title="Trend" value={a.trend} />
        <Card title="RSI (14)" value={a.rsi14?.toFixed(1)} />
      </div>

      <section className="border rounded-lg p-4 bg-white">
        <h2 className="font-semibold mb-3">Technical Values</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <Stat label="SMA 20" value={a.sma20?.toFixed(2)} />
          <Stat label="SMA 50" value={a.sma50?.toFixed(2)} />
          <Stat label="SMA 100" value={a.sma100?.toFixed(2)} />
          <Stat label="SMA 200" value={a.sma200?.toFixed(2)} />
          <Stat label="MACD" value={a.macd?.toFixed(2)} />
          <Stat label="ATR (14)" value={a.atr14?.toFixed(2)} />
          <Stat label="RVOL (vs 20d avg)" value={a.rvol?.toFixed(2)} />
          <Stat label="Avg Vol 20d" value={a.avgVolume20 ? (a.avgVolume20 / 1e6).toFixed(1) + "M" : "—"} />
        </div>
        {a.notes?.length > 0 && (
          <ul className="mt-3 text-xs text-slate-600 list-disc list-inside">
            {a.notes.map((n: string, i: number) => <li key={i}>{n}</li>)}
          </ul>
        )}
      </section>

      <section className="border rounded-lg p-4 bg-white">
        <h2 className="font-semibold mb-3">Support & Resistance</h2>
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-slate-500">Support (swing lows)</div>
            <div className="font-medium">{a.support?.join(", ") || "None identified"}</div>
          </div>
          <div>
            <div className="text-slate-500">Resistance (swing highs)</div>
            <div className="font-medium">{a.resistance?.join(", ") || "None identified above price"}</div>
          </div>
        </div>
      </section>

      <section className="border rounded-lg p-4 bg-white">
        <h2 className="font-semibold mb-3">Setups</h2>
        {a.setups?.map((s: any, i: number) => (
          <div key={i} className="mb-4 pb-4 border-b last:border-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-medium capitalize">{s.type}</span>
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                s.signal === "BUY" ? "bg-green-600 text-white" :
                s.signal === "WATCH" ? "bg-yellow-500 text-white" : "bg-red-500 text-white"
              }`}>{s.signal}</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <Stat label="Entry" value={s.entryLow && s.entryHigh ? `${s.entryLow.toFixed(2)}–${s.entryHigh.toFixed(2)}` : "—"} />
              <Stat label="Stop" value={s.stop?.toFixed(2)} />
              <Stat label="Target 1" value={s.target1?.toFixed(2)} />
              <Stat label="Target 2" value={s.target2?.toFixed(2)} />
              <Stat label="R/R to T1" value={s.rr1} />
              <Stat label="R/R to T2" value={s.rr2} />
            </div>
            <p className="mt-2 text-sm text-slate-700">{s.reasoning}</p>
            <p className="text-xs text-slate-500 mt-1">Invalidation: {s.invalidation}</p>
          </div>
        ))}
      </section>

      <section className="border rounded-lg p-4 bg-white">
        <h2 className="font-semibold mb-3">Recent Completed Daily Bars</h2>
        <div className="overflow-x-auto text-xs">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b">
                <th>Date</th><th>Open</th><th>High</th><th>Low</th><th>Close</th><th>Volume</th>
              </tr>
            </thead>
            <tbody>
              {data.recentPrices.slice().reverse().map((p: any) => (
                <tr key={p.date} className="border-b">
                  <td>{p.date}</td>
                  <td>{p.open}</td>
                  <td>{p.high}</td>
                  <td>{p.low}</td>
                  <td>{p.close}</td>
                  <td>{(p.volume / 1e6).toFixed(1)}M</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-xs text-slate-500">
        {data.dataSource} · Fetched {new Date(data.asOf).toLocaleString()} · {data.candleNote}
      </p>
      <p className="text-xs text-slate-500">{c.qualityNotes}</p>
    </div>
  );
}

function Card({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="border rounded-lg p-4 bg-white">
      <div className="text-xs text-slate-500">{title}</div>
      <div className="text-xl font-semibold mt-1">{value ?? "—"}</div>
      {sub && <div className="text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <div className="text-slate-500 text-xs">{label}</div>
      <div className="font-medium">{value ?? "—"}</div>
    </div>
  );
}
