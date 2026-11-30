import { Archive, ChevronLeft, ChevronRight } from "lucide-react";
import type { WellStatus } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function WellStatusLabel({ status }: { status: WellStatus }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium capitalize",
      status === "active" || status === "ongoing"
        ? "border-primary/30 bg-primary/10 text-primary"
        : "bg-muted text-muted-foreground",
    )}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function WellArchiveLabels({ archived, parentArchived }: {
  archived: boolean;
  parentArchived: boolean;
}) {
  return (
    <>
      {archived && <span className="inline-flex items-center gap-1 rounded-md border bg-muted px-2 py-1 text-xs text-muted-foreground"><Archive className="size-3" /> Archived</span>}
      {parentArchived && <span className="rounded-md border bg-muted px-2 py-1 text-xs text-muted-foreground">Project archived</span>}
    </>
  );
}

export function WellPagination({ page, hasNext, pending, onChange }: {
  page: number;
  hasNext: boolean;
  pending: boolean;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
      <span className="text-sm text-muted-foreground">Page {page}</span>
      <div className="flex gap-2">
        <Button variant="outline" disabled={pending || page === 1} onClick={() => onChange(page - 1)}><ChevronLeft /> Previous</Button>
        <Button variant="outline" disabled={pending || !hasNext || page >= 100_000} onClick={() => onChange(page + 1)}>Next <ChevronRight /></Button>
      </div>
    </div>
  );
}

export function WellQueryError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <Card className="space-y-3 p-4">
      <p role="alert" className="break-words text-sm text-destructive">{error.message}</p>
      <Button variant="outline" onClick={retry}>Retry</Button>
    </Card>
  );
}

export function WellSkeleton() {
  return (
    <div role="status" aria-label="Loading wells" className="space-y-3 p-4">
      {[1, 2, 3].map((row) => <div key={row} className="h-12 animate-pulse rounded-md bg-muted" />)}
    </div>
  );
}
