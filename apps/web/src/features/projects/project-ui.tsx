import { Archive, ChevronLeft, ChevronRight } from "lucide-react";
import type { ProjectStatus } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ProjectStatusLabel({ status }: { status: ProjectStatus }) {
  const active = status === "active" || status === "ongoing";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium capitalize",
        active
          ? "border-primary/30 bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground",
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function ProjectArchiveLabel({ archived }: { archived: boolean }) {
  if (!archived) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
      <Archive aria-hidden="true" className="size-3" /> Archived
    </span>
  );
}

export function ProjectPagination({
  page,
  hasNext,
  pending,
  onChange,
}: {
  page: number;
  hasNext: boolean;
  pending: boolean;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
      <span className="text-sm text-muted-foreground">Page {page}</span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={page === 1 || pending}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft /> Previous
        </Button>
        <Button
          variant="outline"
          disabled={!hasNext || pending || page >= 100_000}
          onClick={() => onChange(page + 1)}
        >
          Next <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

export function ProjectQueryError({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <Card className="space-y-3 p-5">
      <p role="alert" className="text-sm text-destructive">
        {error.message}
      </p>
      <Button variant="outline" onClick={retry}>
        Retry
      </Button>
    </Card>
  );
}
