import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { FolderOpen, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProjectEditor } from "./project-editor";
import { ProjectFilters, type ProjectFiltersValue } from "./project-filters";
import { ProjectTable } from "./project-table";
import { ProjectPagination, ProjectQueryError } from "./project-ui";
import { projectApi } from "./projects.api";

const defaultFilters: ProjectFiltersValue = {
  search: "",
  status: "",
  archive: "available",
};

export function ProjectsPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(defaultFilters);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const projects = useQuery(
    projectApi.list({
      page,
      page_size: 20,
      search: filters.search.trim() || undefined,
      status: filters.status || undefined,
      archive: filters.archive,
    }),
  );

  function changeFilters(value: ProjectFiltersValue) {
    setFilters(value);
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-[1680px] space-y-5 p-4 md:p-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        Workspace / <span className="text-foreground">Projects</span>
      </nav>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage drilling projects and their associated wells.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus /> New project
        </Button>
      </header>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
          <h2 className="font-semibold">Project directory</h2>
          {projects.data && !projects.error && (
            <p className="text-xs text-muted-foreground">
              {projects.data.data.length} shown
            </p>
          )}
        </div>
        <ProjectFilters
          value={filters}
          onChange={changeFilters}
          fetching={projects.isFetching}
          refresh={() => {
            void projects.refetch();
          }}
        />
        {projects.isPending && (
          <div
            role="status"
            aria-label="Loading projects"
            className="space-y-3 p-4"
          >
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-12 animate-pulse rounded-md bg-muted"
              />
            ))}
          </div>
        )}
        {projects.error && (
          <div className="p-4">
            <ProjectQueryError
              error={projects.error}
              retry={() => {
                void projects.refetch();
              }}
            />
          </div>
        )}
        {projects.data && !projects.error && (
          <>
            {projects.data.data.length === 0 ? (
              <div className="space-y-3 p-8 text-center">
                <FolderOpen
                  aria-hidden="true"
                  className="mx-auto size-8 text-muted-foreground"
                />
                <p className="font-medium">No projects found</p>
                <p className="text-sm text-muted-foreground">
                  Change the filters or create a new project.
                </p>
                <Button
                  variant="outline"
                  onClick={() => changeFilters(defaultFilters)}
                >
                  Reset filters
                </Button>
              </div>
            ) : (
              <ProjectTable rows={projects.data.data} />
            )}
            <ProjectPagination
              page={page}
              hasNext={projects.data.meta.has_next}
              pending={projects.isFetching}
              onChange={setPage}
            />
          </>
        )}
      </Card>
      {creating && (
        <ProjectEditor
          onClose={() => setCreating(false)}
          onSaved={(record) => {
            void navigate({
              to: "/projects/$projectId",
              params: { projectId: record.id },
            });
          }}
        />
      )}
    </div>
  );
}
