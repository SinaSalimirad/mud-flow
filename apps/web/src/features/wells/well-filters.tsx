import { RefreshCw, Search } from "lucide-react";
import {
  rigTypes,
  type WellArchiveFilter,
  type WellManagementListQuery,
  wellDesignations,
  wellManagementListQuerySchema,
  wellStatuses,
  wellTypes,
} from "validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ProjectSelect } from "./project-select";

type Filters = Omit<WellManagementListQuery, "page" | "page_size">;
export const defaultWellFilters: Filters = { archive: "available" };

const scopes: { value: WellArchiveFilter; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
];

const enumFilters = [
  { key: "status", label: "Status", options: wellStatuses },
  { key: "designation", label: "Designation", options: wellDesignations },
  { key: "well_type", label: "Well type", options: wellTypes },
  { key: "rig_type", label: "Rig type", options: rigTypes },
] as const;

export function WellFilters({ value, onChange, fetching, refresh }: {
  value: Filters;
  onChange: (value: Filters) => void;
  fetching: boolean;
  refresh: () => void;
}) {
  function changeEnum(key: (typeof enumFilters)[number]["key"], selected: string) {
    const result = wellManagementListQuerySchema.safeParse({
      ...value,
      [key]: selected || undefined,
    });
    if (result.success) {
      const { page: _page, page_size: _pageSize, ...filters } = result.data;
      onChange(filters);
    }
  }
  return (
    <div className="space-y-4 border-b p-4">
      <div role="group" aria-label="Well archive filter" className="grid grid-cols-3 gap-1 rounded-lg border bg-muted/50 p-1 sm:inline-grid">
        {scopes.map((scope) => (
          <Button key={scope.value} variant="ghost" aria-pressed={value.archive === scope.value}
            className={cn("px-2 sm:px-4", value.archive === scope.value && "bg-background text-foreground shadow-sm")}
            onClick={() => onChange({ ...value, archive: scope.value })}>{scope.label}</Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Archive filter applies to the well itself; archived parent projects are shown separately.</p>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input aria-label="Search wells" placeholder="Search well, rig or project" className="pl-9" maxLength={255}
            value={value.search ?? ""} onChange={(event) => onChange({ ...value, search: event.target.value })} />
        </div>
        <Button variant="outline" size="icon" aria-label="Refresh wells" disabled={fetching} onClick={refresh}><RefreshCw className={fetching ? "animate-spin" : ""} /></Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {enumFilters.map((filter) => (
          <div key={filter.key} className="space-y-1">
            <label htmlFor={`well-filter-${filter.key}`} className="text-xs font-medium text-muted-foreground">{filter.label}</label>
            <select id={`well-filter-${filter.key}`} value={value[filter.key] ?? ""}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm capitalize"
              onChange={(event) => changeEnum(filter.key, event.target.value)}>
              <option value="">All</option>
              {filter.options.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
        ))}
      </div>
      <details className="rounded-md border p-3">
        <summary className="cursor-pointer text-sm font-medium">Project filter{value.project_id ? " (selected)" : ""}</summary>
        <div className="mt-3 max-w-md space-y-1">
          <label htmlFor="well-filter-project" className="text-xs text-muted-foreground">Project</label>
          <ProjectSelect id="well-filter-project" value={value.project_id ?? ""} onChange={(project_id) => onChange({ ...value, project_id: project_id || undefined })} />
        </div>
      </details>
    </div>
  );
}
