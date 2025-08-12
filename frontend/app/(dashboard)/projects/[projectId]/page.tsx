import { apiFetch } from "@/lib/backend";
import { Suspense } from "react";
import ProjectInteractive from "./project-interactive";

export const revalidate = 20;
export const dynamic = "force-dynamic";

async function getData(projectId: string) {
  const project = await apiFetch(`/api/v1/projects/${projectId}`, {
    tags: [`project-${projectId}`],
    revalidate: 20,
  });
  const sources = await apiFetch(`/api/v1/projects/${projectId}/sources`, {
    tags: [`project-sources-${projectId}`],
    revalidate: 20,
  });
  return { project, sources };
}

type PageProps = {
  params: Promise<{ projectId: string }>;
};

export default async function ProjectPage({ params }: PageProps) {
  const { projectId } = await params;
  const { project, sources } = await getData(projectId);
  return (
    <Suspense fallback={<div className="card p-6">Loading…</div>}>
      <ProjectInteractive project={project} initialSources={sources} />
    </Suspense>
  );
}
