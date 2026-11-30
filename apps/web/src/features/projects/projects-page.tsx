import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { FolderOpen, Plus, RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import { type ProjectStatus, projectStatuses } from "validation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProjectEditor } from "./project-editor";
import { projectApi } from "./projects.api";
import { ProjectPagination, ProjectQueryError, ProjectStatusLabel } from "./project-ui";

export function ProjectsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProjectStatus | "">("");
  const [creating, setCreating] = useState(false);
  const projects = useQuery(projectApi.list({
    page,
    page_size: 20,
    search: search.trim() || undefined,
    status: status || undefined,
  }));

  return (
    <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage drilling projects and open their associated wells.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus /> New project</Button>
      </header>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <div className="relative min-w-48 flex-1 sm:max-w-sm">
            <Search aria-hidden="true" className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input aria-label="Search projects" placeholder="Search project or oilfield" className="pl-9"
              maxLength={255} value={search} onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }} />
          </div>
          <select aria-label="Filter by project status" value={status}
            onChange={(event) => {
              const selected = projectStatuses.find((value) => value === event.target.value);
              setStatus(selected ?? "");
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm capitalize">
            <option value="">All statuses</option>
            {projectStatuses.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          <Button variant="outline" size="icon" aria-label="Refresh projects" disabled={projects.isFetching}
            onClick={() => { void projects.refetch(); }}>
            <RefreshCw className={projects.isFetching ? "animate-spin" : ""} />
          </Button>
        </div>
        {projects.isPending && (
          <div role="status" aria-label="Loading projects" className="space-y-3 p-4">
            {[1, 2, 3, 4].map((row) => <div key={row} className="h-12 animate-pulse rounded-md bg-muted" />)}
          </div>
        )}
        {projects.error && <div className="p-4"><ProjectQueryError error={projects.error} retry={() => { void projects.refetch(); }} /></div>}
        {projects.data && !projects.error && (
          <>
            {projects.data.data.length === 0 ? (
              <div className="space-y-2 p-10 text-center">
                <FolderOpen aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
                <p className="font-medium">No projects found</p>
                <p className="text-sm text-muted-foreground">Change the filters or create a project.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
                    <tr>{["Project", "Oilfield", "Status", "Start date", "End date", "Currency", ""].map((heading, index) => <th key={heading || "actions"} scope="col" className="px-4 py-3 font-medium">{index === 6 ? <span className="sr-only">Actions</span> : heading}</th>)}</tr>
                  </thead>
                  <tbody>
                    {projects.data.data.map((project) => (
                      <tr key={project.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium">
                          <Link to="/projects/$projectId" params={{ projectId: project.id }} className="hover:text-primary hover:underline">{project.name}</Link>
                        </td>
                        <td className="px-4 py-3">{project.field}</td>
                        <td className="px-4 py-3"><ProjectStatusLabel status={project.status} /></td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{project.startDate ?? "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{project.endDate ?? "—"}</td>
                        <td className="px-4 py-3">{project.currency ?? "—"}</td>
                        <td className="px-4 py-3">
                          <Link to="/projects/$projectId" params={{ projectId: project.id }} className={buttonVariants({ variant: "outline", size: "sm" })}>Open</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <ProjectPagination page={page} hasNext={projects.data.meta.has_next} pending={projects.isFetching} onChange={setPage} />
          </>
        )}
      </Card>
      {creating && <ProjectEditor onClose={() => setCreating(false)} />}
    </div>
  );
}
