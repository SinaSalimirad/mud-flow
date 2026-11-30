import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { type InventoryGrid, type InventoryGridSave, inventoryGridQuerySchema } from "validation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { programApi } from "@/features/wellbore/wellbore.api";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { inventoryApi, inventoryKeys } from "./inventory.api";
import { DailyInventoryTable } from "./inventory-daily-table";
import { sectionLabel } from "./inventory-fields";
import { blankGridEntry, type GridDraft, type GridEntry, hasGap, parseGrid } from "./inventory-grid-form";

function GridEditor({ wellId, grid, writable, editing, onEditingChange, refreshing, reload }: {
  wellId: string; grid: InventoryGrid; writable: boolean; editing: boolean;
  onEditingChange: (editing: boolean) => void; refreshing: boolean; reload: () => void;
}) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<GridDraft>({});
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState("");
  const count = Object.keys(draft).length;
  const gap = hasGap(grid.rows, draft, grid.report_date);
  const mutation = useMutation({
    mutationFn: (input: InventoryGridSave) => inventoryApi.saveGrid(wellId, input),
    onSuccess: async (saved) => {
      setDraft({}); setAcknowledged(false); setError(""); onEditingChange(false);
      await client.invalidateQueries({ queryKey: inventoryKeys.all(wellId) });
      toast.success(`${saved.saved_count} product rows recorded.`);
    },
  });
  function change(id: string, field: keyof GridEntry, value: string) {
    setDraft((current) => ({ ...current, [id]: { ...(current[id] ?? blankGridEntry()), [field]: value } }));
    setError(""); setAcknowledged(false);
  }
  function remove(id: string) {
    setDraft((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setAcknowledged(false);
  }
  function carryForward() {
    setDraft((current) => {
      const next = { ...current };
      for (const row of grid.rows) {
        if (row.can_append && row.recorded_count === 0 && row.initial_stock !== null && !next[row.product.id])
          next[row.product.id] = blankGridEntry();
      }
      return next;
    });
    setAcknowledged(false);
  }
  function save() {
    if (!writable || mutation.isPending || refreshing) return;
    const parsed = parseGrid(grid.rows, draft, grid.report_date, grid.section_id, acknowledged);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const index = issue?.path[0] === "entries" && typeof issue.path[1] === "number" ? issue.path[1] : null;
      const row = index === null ? undefined : grid.rows.filter((item) => draft[item.product.id])[index];
      setError(`${row ? row.product.name + ": " : ""}${issue?.message ?? "Invalid entries."}`);
      return;
    }
    setError(""); mutation.mutate(parsed.data);
  }
  return <section className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-muted-foreground">{grid.rows.length} products · Quantities are packages · Recorded totals through {grid.report_date}</p>
      <div className="flex flex-wrap gap-2">
        {!editing ? <>
          <Button variant="outline" disabled={refreshing} onClick={reload}>Refresh</Button>
          <Button disabled={!writable || refreshing || mutation.isPending || !grid.rows.some((row) => row.can_append)} onClick={() => { mutation.reset(); onEditingChange(true); }}>Edit daily grid</Button>
        </> : <>
          <Button variant="outline" disabled={mutation.isPending || !writable} onClick={carryForward}>Confirm zero activity / carry forward</Button>
          <Button variant="outline" disabled={mutation.isPending} onClick={() => { setDraft({}); setError(""); setAcknowledged(false); mutation.reset(); onEditingChange(false); }}>Cancel</Button>
          <Button disabled={!writable || !count || mutation.isPending || refreshing || (gap && !acknowledged)} onClick={save}>{mutation.isPending ? "Saving…" : `Save ${count} rows`}</Button>
        </>}
      </div>
    </div>
    {editing && <p className="text-sm text-muted-foreground">Enter additional quantities in the input cells beneath the already recorded daily values. The first opening stock must be entered manually; all later openings are calculated by the server. Editing any row prepares its other movement inputs as zero; check them before saving. To record a second section on the same day, save this batch, change section and enter only the additional movements. Saved quantities are never overwritten.</p>}
    {gap && <label className="flex items-start gap-2 rounded-md border p-3 text-sm"><input type="checkbox" checked={acknowledged} disabled={mutation.isPending} onChange={(event) => setAcknowledged(event.target.checked)} /><span>I confirm the displayed last recorded closing stocks for products with a missing previous calendar day. This does not certify the missing days had zero consumption.</span></label>}
    {(error || mutation.error) && <div role="alert" className="space-y-2 rounded-md border p-3 text-sm text-destructive"><p>{error || mutation.error?.message}</p><p className="text-xs text-muted-foreground">If another user changed stock, cancel editing and reload before recording again. No rows from a rejected batch are committed.</p></div>}
    {!grid.rows.length ? <p className="text-sm text-muted-foreground">No products in the catalog. Create a product to start the grid.</p> :
      <DailyInventoryTable rows={grid.rows} draft={draft} editing={editing} pending={mutation.isPending || !writable} onChange={change} onRemove={remove} />}
    <p className="text-xs text-muted-foreground">A dash means no confirmed daily value. Section, month and cumulative columns sum recorded movements only; a zero aggregate does not certify missing records. The displayed section affects Section Used and the attribution of new entries, not daily stock or well totals.</p>
  </section>;
}

export function InventoryDailyGrid({ wellId, writable }: { wellId: string; writable: boolean }) {
  const [date, setDate] = useState("");
  const [section, setSection] = useState("");
  const [editing, setEditing] = useState(false);
  const sections = useQuery(programApi.list(wellId));
  const input = { report_date: date, ...(section ? { section_id: section } : {}) };
  const valid = inventoryGridQuerySchema.safeParse(input).success && (!section || !!sections.data?.some((row) => row.id === section));
  const grid = useQuery({ ...inventoryApi.dailyGrid(wellId, input), enabled: valid, refetchOnWindowFocus: !editing });
  // Keep the reviewed response stable during editing; stale movement IDs are rejected on save.
  const [reviewed, setReviewed] = useState<InventoryGrid>();
  function changeEditing(value: boolean) {
    setReviewed(value ? grid.data : undefined);
    setEditing(value);
  }
  const visible = editing ? reviewed : grid.data;
  return <Card className="min-w-0 space-y-4 p-4">
    <div><h2 className="text-lg font-semibold">Daily chemical inventory</h2><p className="text-sm text-muted-foreground">One row per product, with opening and closing stock and period consumption.</p></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1.5 text-sm"><span className="font-medium">Report date</span><Input type="date" value={date} disabled={editing} onChange={(event) => setDate(event.target.value)} /></label>
      <label className="space-y-1.5 text-sm"><span className="font-medium">Hole section</span><select className="h-9 w-full rounded-md border border-input bg-background px-2" value={section} disabled={editing || sections.isPending || !!sections.error} onChange={(event) => setSection(event.target.value)}>
        <option value="">Unassigned / unknown</option>{sections.data?.map((row) => <option key={row.id} value={row.id}>{sectionLabel(row)}</option>)}
      </select></label>
    </div>
    {sections.error && <WellQueryError error={sections.error} retry={() => { void sections.refetch(); }} />}
    {!valid && <p className="text-sm text-muted-foreground">Select a report date and an available section.</p>}
    {valid && grid.isPending && <WellSkeleton />}
    {valid && grid.error && !editing && <WellQueryError error={grid.error} retry={() => { void grid.refetch(); }} />}
    {valid && visible && (!grid.error || editing) && <GridEditor key={`${date}-${section}`} wellId={wellId} grid={visible} writable={writable} editing={editing} onEditingChange={changeEditing} refreshing={grid.isFetching} reload={() => { void grid.refetch(); }} />}
  </Card>;
}
