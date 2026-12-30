import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * GET /api/companies
 * Returns all screened companies with latest quality score.
 */
export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      orderBy: { qualityScore: "desc" },
      select: {
        ticker: true,
        name: true,
        sector: true,
        qualityScore: true,
        qualityClass: true,
        marketCap: true,
        lastUpdated: true,
      },
    });
    return NextResponse.json(companies);
  } catch (error) {
    return NextResponse.json({ error: "Failed to load companies" }, { status: 500 });
  }
}
