import { NextResponse } from "next/server";
import { computeUsagePeriods } from "@/lib/data/window";

export const dynamic = "force-dynamic";

export async function GET() {
  const usage = computeUsagePeriods();
  return NextResponse.json(usage);
}
