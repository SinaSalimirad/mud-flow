import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { type InventoryProduct, type InventoryProductCreate, inventoryProductCreateSchema, inventoryUnits, inventoryOrigins } from "validation";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { InventoryField, parseNumber } from "./inventory-fields";
import { inventoryApi, inventoryKeys } from "./inventory.api";

const initial = { code: "", name: "", package_quantity: "", package_unit: "", width: "", height: "", sg: "", origin: "unknown" };
export function ProductEditor({ wellId, writable, onClose, onSaved }: {
  wellId: string; writable: boolean; onClose: () => void; onSaved: (product: InventoryProduct) => void;
}) {
  const client = useQueryClient();
  const [error, setError] = useState("");
  const mutation = useMutation({ mutationFn: (input: InventoryProductCreate) => inventoryApi.createProduct(wellId, input),
    onSuccess: async (product) => { await client.invalidateQueries({ queryKey: inventoryKeys.all(wellId) }); toast.success("Product created."); onSaved(product); },
  });
  const form = useForm({ defaultValues: { draft: initial }, onSubmit: ({ value }) => {
    if (!writable || mutation.isPending) return;
    const draft = value.draft;
    const result = inventoryProductCreateSchema.safeParse({ ...draft, code: draft.code.trim().toUpperCase(),
      package_quantity: parseNumber(draft.package_quantity), package_unit: draft.package_unit || null,
      width: parseNumber(draft.width), height: parseNumber(draft.height), sg: parseNumber(draft.sg),
    });
    if (!result.success) { setError(result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("\n")); return; }
    setError(""); mutation.mutate(result.data);
  } });
  return <Sheet title="New product" description="Create a stable package definition. A changed package requires a new product code." pending={mutation.isPending} onClose={onClose}>
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={(event) => { event.preventDefault(); void form.handleSubmit(); }}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        <form.Field name="draft">{(field) => {
          const draft = field.state.value;
          const dimensional = draft.package_unit === "m x m" || draft.package_unit === "cm x cm";
          function patch(changes: Partial<typeof initial>) { field.handleChange({ ...draft, ...changes }); setError(""); mutation.reset(); }
          return <fieldset disabled={!writable || mutation.isPending} className="space-y-4">
            <InventoryField label="Product code *" value={draft.code} onChange={(code) => patch({ code })} />
            <InventoryField label="Product name *" value={draft.name} onChange={(name) => patch({ name })} />
            <label className="block space-y-1.5 text-sm"><span className="font-medium">Package unit</span><select className="h-9 w-full rounded-md border border-input bg-background px-2" value={draft.package_unit} onChange={(event) => patch({ package_unit: event.target.value, package_quantity: "", width: "", height: "" })}>
              <option value="">Not established</option>{inventoryUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
            </select></label>
            {dimensional ? <div className="grid grid-cols-2 gap-3"><InventoryField label="Width *" numeric value={draft.width} onChange={(width) => patch({ width })} /><InventoryField label="Height *" numeric value={draft.height} onChange={(height) => patch({ height })} /></div> :
              <InventoryField label="Quantity per package" numeric disabled={!draft.package_unit} value={draft.package_quantity} onChange={(package_quantity) => patch({ package_quantity })} />}
            <InventoryField label="Specific gravity (SG)" numeric value={draft.sg} onChange={(sg) => patch({ sg })} />
            <label className="block space-y-1.5 text-sm"><span className="font-medium">Origin</span><select className="h-9 w-full rounded-md border border-input bg-background px-2 capitalize" value={draft.origin} onChange={(event) => patch({ origin: event.target.value })}>
              {inventoryOrigins.map((origin) => <option key={origin} value={origin}>{origin}</option>)}
            </select></label>
          </fieldset>;
        }}</form.Field>
        {(error || mutation.error) && <p role="alert" className="whitespace-pre-wrap text-sm text-destructive">{error || mutation.error?.message}</p>}
      </div>
      <footer className="flex justify-end gap-2 border-t p-4"><Button variant="outline" disabled={mutation.isPending} onClick={onClose}>Cancel</Button><Button type="submit" disabled={!writable || mutation.isPending}>Create product</Button></footer>
    </form>
  </Sheet>;
}
