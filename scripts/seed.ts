/**
 * Seed script – run with: npx tsx scripts/seed.ts
 * Creates initial high-quality company records.
 * Requires DATABASE_URL and prisma generate to have been run.
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_COMPANIES = [
  { ticker: "TSLA", name: "Tesla, Inc.", sector: "Consumer Discretionary" },
  { ticker: "NVDA", name: "NVIDIA Corporation", sector: "Technology" },
  { ticker: "PLTR", name: "Palantir Technologies Inc.", sector: "Technology" },
  { ticker: "AAPL", name: "Apple Inc.", sector: "Technology" },
  { ticker: "MSFT", name: "Microsoft Corporation", sector: "Technology" },
  { ticker: "GOOGL", name: "Alphabet Inc.", sector: "Communication Services" },
  { ticker: "AMZN", name: "Amazon.com, Inc.", sector: "Consumer Discretionary" },
  { ticker: "META", name: "Meta Platforms, Inc.", sector: "Communication Services" },
];

async function main() {
  console.log("Seeding companies...");
  for (const c of SEED_COMPANIES) {
    await prisma.company.upsert({
      where: { ticker: c.ticker },
      update: { name: c.name, sector: c.sector },
      create: c,
    });
  }
  console.log("Done.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
