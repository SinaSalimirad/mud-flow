import { z } from "zod";
import { inventoryMovementInputSchema, inventoryProductSchema } from "./inventory.validation";

export const INVENTORY_GRID_LIMIT = 500;
const date = z.iso.date().refine((value) => !value.startsWith("0000"));
export const inventoryGridQuerySchema = z.strictObject({
  report_date: date,
  section_id: z.uuid().optional(),
});
export type InventoryGridQuery = z.infer<typeof inventoryGridQuerySchema>;

const entry = inventoryMovementInputSchema.omit({ report_date: true, section_id: true });
export const inventoryGridSaveSchema = z.strictObject({
  report_date: date,
  section_id: z.uuid().nullable(),
  acknowledge_gap: z.boolean(),
  entries: z.array(entry).min(1).max(INVENTORY_GRID_LIMIT),
}).superRefine((input, ctx) => {
  const seen = new Set<string>();
  input.entries.forEach((row, index) => {
    if (seen.has(row.product_id))
      ctx.addIssue({ code: "custom", path: ["entries", index, "product_id"], message: "Only one row per product per batch." });
    seen.add(row.product_id);
    if ((row.unit_price === null) !== (row.currency === null))
      ctx.addIssue({ code: "custom", path: ["entries", index, "currency"], message: "Price and currency must be supplied together." });
  });
});
export type InventoryGridSave = z.infer<typeof inventoryGridSaveSchema>;

const decimal = z.string().regex(/^\d+\.\d{3}$/);
const stock = z.number().nonnegative().nullable();
export const inventoryGridRowSchema = z.strictObject({
  product: inventoryProductSchema,
  initial_stock: stock,
  final_stock: stock,
  previous_stock_date: date.nullable(),
  previous_day_missing: z.boolean(),
  latest_id: z.uuid().nullable(),
  latest_date: date.nullable(),
  can_append: z.boolean(),
  recorded_count: z.number().int().nonnegative(),
  received: decimal.nullable(),
  used: decimal.nullable(),
  backload: decimal.nullable(),
  daily_costs: z.array(z.strictObject({ currency: z.string().regex(/^[A-Z]{3}$/), known_cost: z.string().regex(/^\d+\.\d{7}$/) })),
  unpriced_used_rows: z.number().int().nonnegative(),
  section_used: decimal,
  monthly_received: decimal,
  monthly_used: decimal,
  monthly_backload: decimal,
  cumulative_received: decimal,
  cumulative_used: decimal,
  cumulative_backload: decimal,
});
export type InventoryGridRow = z.infer<typeof inventoryGridRowSchema>;
export const inventoryGridResponseSchema = z.strictObject({
  report_date: date, section_id: z.uuid().nullable(),
  rows: z.array(inventoryGridRowSchema).max(INVENTORY_GRID_LIMIT),
});
export type InventoryGrid = z.infer<typeof inventoryGridResponseSchema>;
export const inventoryGridSavedSchema = z.strictObject({ saved_count: z.number().int().positive() });
