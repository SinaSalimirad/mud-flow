import { RefreshCw, Search } from "lucide-react";
import {
  type ProjectArchiveFilter,
  type ProjectStatus,
  projectStatuses,
} from "validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const scopes = [
  { value: "available", label: "Available" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
] as const;

export type ProjectFiltersValue = {
  search: string;
  status: ProjectStatus | "";
  archive: ProjectArchiveFilter;
};

export function ProjectFilters({
  value,
  onChange,
  fetching,
  refresh,
}: {
  value: ProjectFiltersValue;
  onChange: (value: ProjectFiltersValue) => void;
  fetching: boolean;
  refresh: () => void;
}) {
  return (
    <div className="space-y-3 border-b p-4">
      <fieldset
        aria-label="Project archive filter"
        className="grid grid-cols-3 gap-1 rounded-lg border bg-muted/50 p-1 sm:inline-grid"
      >
        {scopes.map((scope) => (
          <Button
            key={scope.value}
            variant="ghost"
            aria-pressed={value.archive === scope.value}
            className={cn(
              "min-w-0 px-2 sm:px-4",
              value.archive === scope.value &&
                "bg-background text-foreground shadow-sm",
            )}
            onClick={() => onChange({ ...value, archive: scope.value })}
          >
            {scope.label}
          </Button>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 basis-full sm:flex-1 sm:basis-0">
          <Search
            aria-hidden="true"
            className="absolute left-3 top-2.5 size-4 text-muted-foreground"
          />
          <Input
            aria-label="Search projects"
            placeholder="Search project or oilfield"
            className="pl-9"
            maxLength={255}
            value={value.search}
            onChange={(event) =>
              onChange({ ...value, search: event.target.value })
            }
          />
        </div>
        <select
          aria-label="Filter by project status"
          value={value.status}
          onChange={(event) => {
            const status = projectStatuses.find(
              (item) => item === event.target.value,
            );
            onChange({ ...value, status: status ?? "" });
          }}
          className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm capitalize sm:flex-none"
        >
          <option value="">All statuses</option>
          {projectStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          size="icon"
          aria-label="Refresh projects"
          disabled={fetching}
          onClick={refresh}
        >
          <RefreshCw className={fetching ? "animate-spin" : ""} />
        </Button>
      </div>
    </div>
  );
}
