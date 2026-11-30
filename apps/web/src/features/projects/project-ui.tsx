import type { ProjectStatus } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ProjectStatusLabel({ status }: { status: ProjectStatus }) {
  const styles = {
    active: "bg-success text-success-foreground",
    ongoing: "bg-info text-info-foreground",
    pending: "bg-neutral-status text-neutral-status-foreground",
    suspended: "bg-warning text-warning-foreground",
    finished: "bg-secondary text-secondary-foreground",
  };
  return <span className={cn("inline-flex rounded-md px-2 py-1 text-xs font-medium capitalize", styles[status])}>{status}</span>;
}

export function ProjectPagination({
  page, hasNext, pending, onChange,
}: {
  page: number;
  hasNext: boolean;
  pending: boolean;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
      <Button variant="outline" disabled={page === 1 || pending} onClick={() => onChange(page - 1)}>Previous</Button>
      <span className="text-sm text-muted-foreground">Page {page}</span>
      <Button variant="outline" disabled={!hasNext || pending} onClick={() => onChange(page + 1)}>Next</Button>
    </div>
  );
}

export function ProjectQueryError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <Card className="space-y-3 p-5">
      <p role="alert" className="text-sm text-destructive">{error.message}</p>
      <Button variant="outline" onClick={retry}>Retry</Button>
    </Card>
  );
}
