import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { type InventoryMovement, type InventoryMovementCreate, type InventoryProduct, inventoryMovementCreateSchema } from "validation";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { programApi } from "@/features/wellbore/wellbore.api";
import { WellQueryError, WellSkeleton } from "@/features/wells/well-ui";
import { InventoryField, parseNumber, packageLabel, sectionLabel } from "./inventory-fields";
import { inventoryApi, inventoryKeys } from "./inventory.api";

export function MovementEditor({ wellId, product, previous, writable, onClose, onSaved }: {
  wellId: string; product: InventoryProduct; previous: InventoryMovement | undefined; writable: boolean; onClose: () => void; onSaved: () => void;
}) {
  const client = useQueryClient();
  const [error, setError] = useState("");
  const sections = useQuery({ ...programApi.list(wellId), refetchOnMount: "always" });
  const [openingRecord] = useState(previous);
  const initial = { report_date: previous?.report_date ?? "", section_id: "", initial_stock: "", received: "", used: "", backload: "", unit_price: "", currency: "", note: "" };
  const mutation = useMutation({ mutationFn: (input: InventoryMovementCreate) => inventoryApi.createMovement(wellId, input),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: inventoryKeys.all(wellId) }); toast.success("Movement recorded."); onSaved(); },
    onError: () => { void client.invalidateQueries({ queryKey: inventoryKeys.all(wellId) }); },
  });
  const form = useForm({ defaultValues: { draft: initial }, onSubmit: ({ value }) => {
    if (!writable || mutation.isPending || sections.isPending || sections.error) return;
    const draft = value.draft;
    const result = inventoryMovementCreateSchema.safeParse({ ...draft, product_id: product.id,
      expected_previous_id: openingRecord?.id ?? null, section_id: draft.section_id || null,
      initial_stock: openingRecord ? null : parseNumber(draft.initial_stock), received: parseNumber(draft.received),
      used: parseNumber(draft.used), backload: parseNumber(draft.backload), unit_price: parseNumber(draft.unit_price),
      currency: draft.currency.trim().toUpperCase() || null, note: draft.note.trim() || null,
    });
    if (!result.success) { setError(result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("\n")); return; }
    setError(""); mutation.mutate(result.data);
  } });
  return <Sheet title="Record stock movement" description={`${product.name} · ${packageLabel(product)}`} pending={mutation.isPending} onClose={onClose}>
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => { event.preventDefault(); void form.handleSubmit(); }}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        {sections.isPending && <WellSkeleton />}
        {sections.error && <WellQueryError error={sections.error} retry={() => { void sections.refetch(); }} />}
        <form.Field name="draft">{(field) => {
          const draft = field.state.value;
          function patch(changes: Partial<typeof initial>) { field.handleChange({ ...draft, ...changes }); setError(""); mutation.reset(); }
          return <fieldset disabled={!writable || mutation.isPending || sections.isPending || !!sections.error} className="space-y-4">
            <InventoryField label="Report date *" date value={draft.report_date} onChange={(report_date) => patch({ report_date })} />
            <label className="block space-y-1.5 text-sm"><span className="font-medium">Hole section (program)</span>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2" value={draft.section_id} onChange={(event) => patch({ section_id: event.target.value })}>
                <option value="">Unassigned / unknown</option>
                {sections.data?.map((section) => <option key={section.id} value={section.id}>{sectionLabel(section)}</option>)}
              </select>
            </label>
            {openingRecord ? <div className="rounded-md border p-3 text-sm"><p className="font-medium">Opening stock: {openingRecord.final_stock} packages</p><p className="text-muted-foreground">Last record: {openingRecord.report_date} · #{openingRecord.sequence}. Same-day entries are allowed; earlier dates are not.</p></div> : <InventoryField label="First opening stock (packages) *" numeric value={draft.initial_stock} onChange={(initial_stock) => patch({ initial_stock })} />}
            <div className="grid gap-3 sm:grid-cols-2">
              <InventoryField label="Received (packages) *" numeric value={draft.received} onChange={(received) => patch({ received })} />
              <InventoryField label="Used (packages) *" numeric value={draft.used} onChange={(used) => patch({ used })} />
              <InventoryField label="Backload (packages) *" numeric value={draft.backload} onChange={(backload) => patch({ backload })} />
              <InventoryField label="Unit price per package" numeric value={draft.unit_price} onChange={(unit_price) => patch({ unit_price })} />
              <InventoryField label="Currency (e.g. EUR)" value={draft.currency} onChange={(currency) => patch({ currency })} />
            </div>
            <p className="text-xs text-muted-foreground">Enter explicit zero for no movement. If consumption spans two sections, create separate rows and do not repeat receipts or returns. Unassigned usage is included in month and well totals. Saved movements cannot be edited or deleted.</p>
            <label className="block space-y-1.5 text-sm"><span className="font-medium">Note</span><textarea className="w-full rounded-md border border-input bg-background p-2" rows={3} maxLength={2000} value={draft.note} onChange={(event) => patch({ note: event.target.value })} /></label>
          </fieldset>;
        }}</form.Field>
        {(error || mutation.error) && <p role="alert" className="whitespace-pre-wrap text-sm text-destructive">{error || mutation.error?.message}</p>}
      </div>
      <footer className="flex justify-end gap-2 border-t p-4"><Button variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button><Button type="submit" disabled={!writable || mutation.isPending || sections.isPending || !!sections.error}>Record movement</Button></footer>
    </form>
  </Sheet>;
}
