import { TopBar } from "@/components/layout/TopBar";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import type { ProjectStat } from "@/lib/types";

const BASE = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

async function fetchProjects(): Promise<ProjectStat[]> {
  try {
    const res = await fetch(`${BASE}/api/projects`, { cache: "no-store" });
    if (!res.ok) return [];
    const json = await res.json();
    return json.projects ?? [];
  } catch {
    return [];
  }
}

export default async function ProjectsPage() {
  const projects = await fetchProjects();

  return (
    <>
      <TopBar title="Projects" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {projects.length} project{projects.length !== 1 ? "s" : ""} found
            </p>
          </div>
          <ProjectsTable projects={projects} />
        </div>
      </main>
    </>
  );
}
