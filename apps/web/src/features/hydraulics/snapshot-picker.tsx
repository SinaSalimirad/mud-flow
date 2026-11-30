import { Button } from "@/components/ui/button";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";

type Snapshot = { id: string; name: string; revision: number };
type Page = { data: Snapshot[]; meta: { has_next: boolean } };

export function SnapshotPicker({ label, value, selected, data, error, pending, page, disabled, onSelect, onPage, retry }: {
  label: string;
  value: string;
  selected: Snapshot | undefined;
  data: Page | undefined;
  error: Error | null;
  pending: boolean;
  page: number;
  disabled: boolean;
  onSelect: (snapshot: Snapshot | undefined) => void;
  onPage: (page: number) => void;
  retry: () => void;
}) {
  const options = data?.data ?? [];
  const visible = selected && !options.some((row) => row.id === selected.id) ? [selected, ...options] : options;
  return <section className="space-y-2">
    <label className="block space-y-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={value}
        disabled={disabled || pending || !!error} onChange={(event) => onSelect(visible.find((row) => row.id === event.target.value))}>
        <option value="">Select a revision</option>
        {visible.map((row) => <option key={row.id} value={row.id}>{row.name} · Rev {row.revision}</option>)}
      </select>
    </label>
    {pending && <WellSkeleton />}
    {error && <WellQueryError error={error} retry={retry} />}
    {!pending && !error && !options.length && <p className="text-xs text-muted-foreground">No snapshots on this page.</p>}
    <div className="flex items-center justify-between gap-2">
      <Button size="sm" variant="outline" disabled={disabled || pending || page === 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="text-xs text-muted-foreground">Page {page}</span>
      <Button size="sm" variant="outline" disabled={disabled || pending || !data?.meta.has_next || page >= 100000} onClick={() => onPage(page + 1)}>Next</Button>
    </div>
  </section>;
}
