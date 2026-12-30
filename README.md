# AI-Powered Swing Trading Intelligence Platform

A research and paper-trading system that screens fundamentally strong companies and identifies swing-trading opportunities. **No real trades are executed.**

## Core Principles

- Fundamental quality is a mandatory filter — technical signals alone never generate a BUY.
- Every recommendation is logged immutably and paper-traded automatically.
- The system measures its own performance over time.
- Fully portable — runs independently of Grok / X Premium after the trial ends.
- Prefer free tiers. No paid services are activated without explicit approval.

## Tech Stack

- **Frontend + API**: Next.js 15 (App Router) + TypeScript + Tailwind
- **Database**: PostgreSQL (Neon free tier recommended)
- **ORM**: Prisma
- **Market data**:
  - Fundamentals: SEC EDGAR (official, free, no key)
  - Prices: Finnhub free tier (or Alpha Vantage)
- **Email**: Resend free tier
- **Hosting**: Cloudflare Pages/Workers or Vercel (free tiers)

## Quick Start

1. Clone the repo:
   ```bash
   git clone https://github.com/ggeetag/grok-trading-project.git
   cd grok-trading-project
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Copy environment template:
   ```bash
   cp .env.example .env.local
   ```

4. Fill in `.env.local` (see below).

5. Push the schema to your database:
   ```bash
   npx prisma db push
   npx prisma generate
   ```

6. Run the development server:
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

```env
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"
FINNHUB_API_KEY=your_free_key_here
RESEND_API_KEY=your_resend_key_here
# Optional
GROK_API_KEY=optional_for_ai_summaries
```

## Data Sources (Free)

| Data | Source | Notes |
|------|--------|-------|
| Financial statements & filings | SEC EDGAR | Official, free, no key required |
| Stock quotes & history | Finnhub free | 60 calls/min; real-time US quotes available |
| Technical indicators | Calculated locally | RSI, MACD, MAs from price history |
| Email | Resend | 3,000 emails/month free |

All data is labeled with its source and delay status. No figures are fabricated.

## Development Roadmap

- [x] Project structure & schema
- [ ] Fundamental screening (SEC EDGAR)
- [ ] Price ingestion + technical indicators
- [ ] Recommendation engine + immutable logging
- [ ] Paper-trading simulator
- [ ] Dashboard UI
- [ ] Email alerts + cron
- [ ] Independent deployment verification

## License

Private / personal research use.
