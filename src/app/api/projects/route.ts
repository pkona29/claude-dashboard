import { NextResponse } from "next/server";
import { getProjects } from "@/lib/data/projects";

export const dynamic = "force-dynamic";

export async function GET() {
  const projects = getProjects();
  return NextResponse.json({ projects });
}
