import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Archive,
  ArchiveRestore,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  Pencil,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { type Project, projectParamsSchema } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProjectEditor } from "./project-editor";
import { ProjectLifecycleDialog } from "./project-lifecycle-dialog";
import {
  ProjectArchiveLabel,
  ProjectQueryError,
  ProjectStatusLabel,
} from "./project-ui";
import { ProjectWells } from "./project-wells";
import { projectApi } from "./projects.api";

function ProjectInformation({
  project,
  onLifecycle,
}: {
  project: Project;
  onLifecycle: () => void;
}) {
  const archived = project.archived_at !== null;
  return (
    <Card className="space-y-4 p-4">
      <h2 className="font-semibold">Project information</h2>
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">Description</p>
        <p className="whitespace-pre-wrap break-words text-sm">
          {project.description || "No description provided."}
        </p>
      </div>
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">Organization UUID</p>
        <p className="break-all font-mono text-xs">{project.organizationId}</p>
      </div>
      <div className="space-y-3 border-t pt-4">
        <div>
          <h3 className="text-sm font-medium">Archive lifecycle</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {archived
              ? "Archived. Operational status and engineering records are preserved."
              : "Available. Archiving blocks further project and wellbore modifications without deleting records."}
          </p>
          {project.archived_at && (
            <p className="mt-2 text-xs text-muted-foreground">
              Archived at {new Date(project.archived_at).toLocaleString()}
            </p>
          )}
        </div>
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          onClick={onLifecycle}
        >
          {archived ? <ArchiveRestore /> : <Archive />}
          {archived ? "Restore project" : "Archive project"}
        </Button>
      </div>
    </Card>
  );
}

function ProjectDetailsContent({ projectId }: { projectId: string }) {
  const project = useQuery(projectApi.detail(projectId));
  const [editing, setEditing] = useState(false);
  const [lifecycleProject, setLifecycleProject] = useState<Project>();

  if (project.isPending)
    return (
      <div role="status" aria-label="Loading project" className="space-y-4 p-6">
        <div className="h-10 w-1/2 animate-pulse rounded-md bg-muted" />
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  if (project.error && !project.data)
    return (
      <div className="p-6">
        <ProjectQueryError
          error={project.error}
          retry={() => {
            void project.refetch();
          }}
        />
      </div>
    );
  if (!project.data) return null;
  const record = project.data;
  const archived = record.archived_at !== null;

  return (
    <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" /> Back to projects
      </Link>
      {project.error && (
        <ProjectQueryError
          error={project.error}
          retry={() => {
            void project.refetch();
          }}
        />
      )}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-semibold tracking-tight">
              {record.name}
            </h1>
            <ProjectStatusLabel status={record.status} />
            <ProjectArchiveLabel archived={archived} />
          </div>
          <p className="break-words text-sm text-muted-foreground">
            {record.field} · Project overview
          </p>
        </div>
        <Button
          variant="outline"
          disabled={archived || !!project.error}
          onClick={() => setEditing(true)}
        >
          <Pencil /> Edit project
        </Button>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { label: "Start date", value: record.startDate, icon: Calendar },
          { label: "End date", value: record.endDate, icon: CalendarCheck },
          { label: "Currency", value: record.currency, icon: Wallet },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="min-w-0 space-y-2 p-3 sm:p-4">
            <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="break-words text-base font-semibold tabular-nums sm:text-xl">
              {value ?? "—"}
            </p>
          </Card>
        ))}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ProjectWells
          key={`${projectId}:${archived}`}
          projectId={projectId}
          archived={archived}
        />
        <ProjectInformation
          project={record}
          onLifecycle={() => setLifecycleProject(record)}
        />
      </div>
      {editing && !archived && (
        <ProjectEditor project={record} onClose={() => setEditing(false)} />
      )}
      {lifecycleProject && (
        <ProjectLifecycleDialog
          project={lifecycleProject}
          onClose={() => setLifecycleProject(undefined)}
        />
      )}
    </div>
  );
}

export function ProjectDetails({ projectId }: { projectId: string }) {
  const parsed = projectParamsSchema.safeParse({ projectId });
  if (!parsed.success) {
    return (
      <div className="space-y-3 p-6">
        <p role="alert">Invalid project identifier.</p>
        <Link to="/projects" className="text-primary underline">
          Back to projects
        </Link>
      </div>
    );
  }
  return (
    <ProjectDetailsContent key={projectId} projectId={parsed.data.projectId} />
  );
}
