import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const CONFIG_PATH = path.join(
  process.env.HOME ?? "",
  ".claude",
  "dashboard-config.json"
);

interface CalibrationRequest {
  /** Which window to calibrate: "fiveHour" or "weekly" */
  window: "fiveHour" | "weekly";
  /** Current token count from our dashboard for this window */
  currentTokens: number;
  /** Percentage shown in the Claude app (e.g. 7 for "7% used") */
  appPercent: number;
}

interface DashboardConfig {
  fiveHourTokenLimit?: number;
  weeklyTokenLimit?: number;
}

export async function POST(req: NextRequest) {
  let body: CalibrationRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { window: win, currentTokens, appPercent } = body;
  if (!win || currentTokens == null || appPercent == null) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (appPercent <= 0 || appPercent > 100) {
    return NextResponse.json({ error: "appPercent must be 1–100" }, { status: 400 });
  }
  if (currentTokens <= 0) {
    return NextResponse.json({ error: "No tokens in window to calibrate from" }, { status: 400 });
  }

  const estimatedLimit = Math.round(currentTokens / (appPercent / 100));

  // Read existing config
  let config: DashboardConfig = {};
  try {
    config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));
  } catch {
    // File doesn't exist yet — start fresh
  }

  if (win === "fiveHour") {
    config.fiveHourTokenLimit = estimatedLimit;
  } else {
    config.weeklyTokenLimit = estimatedLimit;
  }

  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));

  return NextResponse.json({ estimatedLimit });
}
