import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { projectApi } from "@/features/projects/projects.api";
import { WellQueryError } from "./well-ui";

export function ProjectSelect({ id, value, onChange, disabled, availableOnly = false }: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  availableOnly?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const projects = useQuery(projectApi.list({
    page,
    page_size: 20,
    search: search.trim() || undefined,
    archive: availableOnly ? "available" : "all",
  }));
  const selected = useQuery({
    ...projectApi.detail(value),
    enabled: value !== "",
  });
  const rows = projects.data?.data ?? [];
  const selectedOutsidePage = value && !rows.some((row) => row.id === value);
  const unavailable = availableOnly && selected.data?.archived_at != null;
  return (
    <div className="min-w-0 space-y-2">
      <Input
        aria-label="Search projects"
        placeholder="Find a project"
        maxLength={255}
        value={search}
        disabled={disabled}
        onChange={(event) => { setSearch(event.target.value); setPage(1); }}
      />
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
      >
        <option value="">{availableOnly ? "Choose project" : "All projects"}</option>
        {selectedOutsidePage && <option value={value}>{selected.data?.name ?? value}</option>}
        {rows.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}{project.archived_at ? " (archived)" : ""}
          </option>
        ))}
      </select>
      {projects.isPending && <p role="status" className="text-xs text-muted-foreground">Loading projects…</p>}
      {projects.error && <WellQueryError error={projects.error} retry={() => { void projects.refetch(); }} />}
      {selected.error && value && <p role="alert" className="text-xs text-destructive">Selected project could not be verified.</p>}
      {unavailable && <p role="alert" className="text-xs text-destructive">This project is archived. Choose an available project.</p>}
      <div className="flex items-center justify-between gap-2">
        <Button size="sm" variant="outline" disabled={disabled || page === 1 || projects.isFetching} onClick={() => setPage(page - 1)}>Previous</Button>
        <span className="text-xs text-muted-foreground">Page {page}</span>
        <Button size="sm" variant="outline" disabled={disabled || page >= 100_000 || !projects.data?.meta.has_next || projects.isFetching} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
