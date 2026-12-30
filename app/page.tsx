export default function HomePage() {
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-2">Market Overview</h2>
        <p className="text-slate-600">
          Research and paper-trading dashboard. No real trades are executed.
        </p>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <Card title="Approved Universe" description="Fundamentally screened companies" />
        <Card title="Swing Opportunities" description="BUY / WATCH / AVOID signals" />
        <Card title="Paper Portfolio" description="Simulated performance tracking" />
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-2">Status</h3>
        <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
          <li>Core schema and scoring engine ready</li>
          <li>SEC EDGAR fundamentals integration started</li>
          <li>Technical indicators (RSI, SMA, MACD) implemented locally</li>
          <li>Dashboard UI in progress</li>
          <li>Email alerts and full simulator next</li>
        </ul>
      </section>
    </div>
  );
}

function Card({ title, description }: { title: string; description: string }) {
  return (
    <div className="border rounded-lg p-4 bg-white shadow-sm">
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-slate-500 mt-1">{description}</p>
    </div>
  );
}
