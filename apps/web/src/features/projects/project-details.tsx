import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Pencil } from "lucide-react";
import { useState } from "react";
import { projectParamsSchema, type WellSummary } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSelectedWell } from "@/features/wells/selected-well";
import { wellsQuery } from "@/features/wells/wells.api";
import { ProjectEditor } from "./project-editor";
import { projectApi } from "./projects.api";
import { ProjectPagination, ProjectQueryError, ProjectStatusLabel } from "./project-ui";

function ProjectWells({ projectId }: { projectId: string }) {
  const [page, setPage] = useState(1);
  const wells = useQuery(wellsQuery(page, projectId));
  const { selectWell } = useSelectedWell();
  const navigate = useNavigate();

  function openWell(well: WellSummary) {
    selectWell(well);
    void navigate({ to: "/wellbore/geometry" });
  }

  return (
    <Card className="overflow-hidden">
      <div className="border-b p-4">
        <h2 className="font-semibold">Associated wells</h2>
        <p className="mt-1 text-sm text-muted-foreground">Open a well to work with its geometry and directional survey.</p>
      </div>
      {wells.isPending && <p role="status" className="p-4 text-sm text-muted-foreground">Loading wells…</p>}
      {wells.error && <div className="p-4"><ProjectQueryError error={wells.error} retry={() => { void wells.refetch(); }} /></div>}
      {wells.data && !wells.error && (
        <>
          {wells.data.data.length === 0 && <p className="p-6 text-sm text-muted-foreground">No wells are associated with this project.</p>}
          <ul className="divide-y">
            {wells.data.data.map((well) => (
              <li key={well.id}>
                <button type="button" onClick={() => openWell(well)} className="flex w-full items-center justify-between p-4 text-left hover:bg-accent hover:text-accent-foreground">
                  <span className="font-medium">{well.name}</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <ProjectPagination page={page} hasNext={wells.data.meta.has_next} pending={wells.isFetching} onChange={setPage} />
        </>
      )}
    </Card>
  );
}

function ProjectDetailsContent({ projectId }: { projectId: string }) {
  const project = useQuery(projectApi.detail(projectId));
  const [editing, setEditing] = useState(false);

  if (project.isPending) return <p role="status" className="p-6 text-sm text-muted-foreground">Loading project…</p>;
  if (project.error) return <div className="p-6"><ProjectQueryError error={project.error} retry={() => { void project.refetch(); }} /></div>;
  if (!project.data) return null;
  const record = project.data;

  return (
    <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link to="/projects" className="hover:text-foreground">Projects</Link>
        <ChevronRight aria-hidden="true" className="size-3" />
        <span className="text-foreground">{record.name}</span>
      </nav>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{record.name}</h1>
            <ProjectStatusLabel status={record.status} />
          </div>
          <p className="text-sm text-muted-foreground">{record.field}</p>
        </div>
        <Button variant="outline" onClick={() => setEditing(true)}><Pencil /> Edit project</Button>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Start date", value: record.startDate },
          { label: "End date", value: record.endDate },
          { label: "Currency", value: record.currency },
        ].map((metric) => (
          <Card key={metric.label} className="space-y-1 p-4">
            <p className="text-xs text-muted-foreground">{metric.label}</p>
            <p className="text-xl font-semibold tabular-nums">{metric.value ?? "—"}</p>
          </Card>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ProjectWells key={projectId} projectId={projectId} />
        <Card className="space-y-4 p-4">
          <h2 className="font-semibold">Project information</h2>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Description</p>
            <p className="whitespace-pre-wrap break-words text-sm">{record.description || "No description provided."}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Organization UUID</p>
            <p className="break-all font-mono text-xs">{record.organizationId}</p>
          </div>
        </Card>
      </div>
      {editing && <ProjectEditor project={record} onClose={() => setEditing(false)} />}
    </div>
  );
}

export function ProjectDetails({ projectId }: { projectId: string }) {
  const parsed = projectParamsSchema.safeParse({ projectId });
  if (!parsed.success) {
    return <div className="space-y-3 p-6"><p role="alert">Invalid project identifier.</p><Link to="/projects" className="text-primary underline">Back to projects</Link></div>;
  }
  return <ProjectDetailsContent key={projectId} projectId={parsed.data.projectId} />;
}
