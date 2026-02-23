import { NextResponse } from "next/server";
import { getRecentSessions } from "@/lib/data/sessions";

export const dynamic = "force-dynamic";

export async function GET() {
  const sessions = getRecentSessions();
  return NextResponse.json({ sessions });
}
