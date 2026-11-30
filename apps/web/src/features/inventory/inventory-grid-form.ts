import { type InventoryGridRow, inventoryGridSaveSchema } from "validation";
import { parseNumber } from "./inventory-fields";

export type GridEntry = {
  initial_stock: string; received: string; used: string; backload: string; unit_price: string; currency: string;
};
export type GridDraft = Record<string, GridEntry>;
export function blankGridEntry(): GridEntry {
  return { initial_stock: "", received: "0", used: "0", backload: "0", unit_price: "", currency: "" };
}
export function parseGrid(rows: InventoryGridRow[], drafts: GridDraft, date: string, section: string | null, acknowledged: boolean) {
  const entries = rows.flatMap((row) => {
    const draft = drafts[row.product.id];
    if (!draft) return [];
    return [{
      product_id: row.product.id, expected_previous_id: row.latest_id,
      initial_stock: row.latest_id === null ? parseNumber(draft.initial_stock) : null,
      received: parseNumber(draft.received), used: parseNumber(draft.used), backload: parseNumber(draft.backload),
      unit_price: parseNumber(draft.unit_price), currency: draft.currency.trim().toUpperCase() || null, note: null,
    }];
  });
  return inventoryGridSaveSchema.safeParse({
    report_date: date, section_id: section, acknowledge_gap: acknowledged, entries,
  } satisfies { report_date: string; section_id: string | null; acknowledge_gap: boolean; entries: unknown[] });
}
export function hasGap(rows: InventoryGridRow[], drafts: GridDraft, date: string) {
  return rows.some((row) => !!drafts[row.product.id] && row.previous_day_missing && row.latest_date !== date);
}
