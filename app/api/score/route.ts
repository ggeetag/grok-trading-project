import { NextResponse } from "next/server";
import { scoreFundamentals } from "@/lib/scoring";

/**
 * Example endpoint that returns a quality score for a given set of inputs.
 * In production this will be called after fetching real EDGAR data.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = scoreFundamentals(body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
}
