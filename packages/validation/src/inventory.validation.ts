import { z } from "zod";
import { wellboreNumericSchema } from "./wellbore.validation";

export const inventoryUnits = ["kg", "lb", "mt", "gal", "lit", "m3", "bbl", "pcs", "set", "m x m", "cm x cm"] as const;
export const inventoryOrigins = ["local", "foreign", "unknown"] as const;
const quantity = wellboreNumericSchema(12, 3).min(0);
const price = wellboreNumericSchema(12, 4).min(0);
const currency = z.string().regex(/^[A-Z]{3}$/, "Use a three-letter currency code.");
const label = z.string().trim().min(1).max(255);
const date = z.iso.date().refine((value) => !value.startsWith("0000"));
const amount = wellboreNumericSchema(12, 3).positive();
const decimal = z.string().regex(/^\d+\.\d+$/);
const cost = z.string().regex(/^\d+\.\d{7}$/);
const productShape = {
  code: z.string().trim().min(1).max(50).regex(/^[A-Z0-9_-]+$/),
  name: label,
  package_quantity: amount.nullable(),
  package_unit: z.enum(inventoryUnits).nullable(),
  width: amount.nullable(),
  height: amount.nullable(),
  sg: wellboreNumericSchema(8, 4).positive().nullable(),
  origin: z.enum(inventoryOrigins),
};
export const inventoryProductCreateSchema = z.strictObject(productShape).superRefine((product, ctx) => {
  const dimensional = product.package_unit === "m x m" || product.package_unit === "cm x cm";
  const dimensions = product.width !== null && product.height !== null;
  if (dimensional ? !dimensions || product.package_quantity !== null : product.width !== null || product.height !== null || ((product.package_unit === null) !== (product.package_quantity === null))) {
    ctx.addIssue({ code: "custom", path: ["package_unit"], message: "Use quantity and unit together, or both dimensions for a dimensional package. Unknown packaging may remain blank." });
  }
});
export type InventoryProductCreate = z.infer<typeof inventoryProductCreateSchema>;
export const inventoryProductSchema = inventoryProductCreateSchema.safeExtend({
  id: z.uuid(), well_id: z.uuid(), created_at: z.iso.datetime({ offset: true }),
});
export type InventoryProduct = z.infer<typeof inventoryProductSchema>;
const movementShape = {
  product_id: z.uuid(), report_date: date, section_id: z.uuid().nullable(),
  initial_stock: quantity.nullable(), received: quantity, used: quantity, backload: quantity,
  unit_price: price.nullable(), currency: currency.nullable(),
  note: z.string().trim().max(2000).nullable(),
};
export const inventoryMovementInputSchema = z.strictObject({
  ...movementShape, expected_previous_id: z.uuid().nullable(),
});
export const inventoryMovementCreateSchema = inventoryMovementInputSchema.refine((row) => (row.unit_price === null) === (row.currency === null), {
  path: ["currency"], error: "Price and currency must be supplied together.",
});
export type InventoryMovementCreate = z.infer<typeof inventoryMovementCreateSchema>;
export const inventoryMovementSchema = z.strictObject({
  ...movementShape, id: z.uuid(), well_id: z.uuid(), initial_stock: quantity,
  sequence: z.number().int().positive(), section_label: label.nullable(),
  created_at: z.iso.datetime({ offset: true }), final_stock: quantity,
  used_cost: cost.nullable(), product: inventoryProductSchema,
});
export type InventoryMovement = z.infer<typeof inventoryMovementSchema>;
const page = z.union([z.string().regex(/^\d+$/), z.number()]).pipe(z.coerce.number<string | number>().int().positive());
export const inventoryPageSchema = z.object({ page: page.pipe(z.number().max(100000)).default(1), page_size: page.pipe(z.number().max(100)).default(20) });
export const inventoryMovementQuerySchema = inventoryPageSchema.extend({ product_id: z.uuid().optional(), report_date: date.optional() });
export type InventoryPage = z.infer<typeof inventoryPageSchema>;
export type InventoryMovementQuery = z.infer<typeof inventoryMovementQuerySchema>;
const meta = z.strictObject({ page: z.number(), page_size: z.number(), has_next: z.boolean() });
export const inventoryProductsResponseSchema = z.strictObject({ data: z.array(inventoryProductSchema), meta });
export const inventoryMovementsResponseSchema = z.strictObject({ data: z.array(inventoryMovementSchema), meta });
export const inventoryWellParamsSchema = z.strictObject({ wellId: z.uuid() });
export const inventoryCostQuerySchema = z.object({ from: date, to: date }).refine((value) => value.from <= value.to, { path: ["to"], error: "End date precedes start date." });
const costRow = z.strictObject({ currency, known_cost: cost });
export const inventoryCostSchema = z.strictObject({
  from: date, to: date, unpriced_used_rows: z.number().int().nonnegative(), costs: z.array(costRow),
});
export const inventoryAnalyticsScopes = ["monthly", "section", "total", "period"] as const;
export const inventoryAnalyticsQuerySchema = inventoryPageSchema.extend({
  scope: z.enum(inventoryAnalyticsScopes),
  month: z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/).optional(),
  section_id: z.union([z.uuid(), z.literal("unassigned")]).optional(),
  from: date.optional(), to: date.optional(),
}).superRefine((input, ctx) => {
  const month = input.scope === "monthly";
  const section = input.scope === "section";
  const period = input.scope === "period";
  if (month !== (input.month !== undefined)) ctx.addIssue({ code: "custom", path: ["month"], message: "Supply a month only for monthly scope." });
  if (section !== (input.section_id !== undefined)) ctx.addIssue({ code: "custom", path: ["section_id"], message: "Select a section or unassigned only for section scope." });
  if (period ? !input.from || !input.to || input.from > input.to : input.from !== undefined || input.to !== undefined)
    ctx.addIssue({ code: "custom", path: ["to"], message: "Supply an ordered date range only for period scope." });
});
export type InventoryAnalyticsQuery = z.infer<typeof inventoryAnalyticsQuerySchema>;
export const inventoryAnalyticsResponseSchema = z.strictObject({
  data: z.array(z.strictObject({
    product: inventoryProductSchema, received: decimal, used: decimal, backload: decimal,
    net_used: decimal.nullable(), unassigned_used: decimal,
    movement_count: z.number().int().nonnegative(), unpriced_used_rows: z.number().int().nonnegative(),
    costs: z.array(costRow),
  })),
  meta,
  summary: z.strictObject({ movement_count: z.number().int().nonnegative(), unassigned_used_rows: z.number().int().nonnegative(),
    unpriced_used_rows: z.number().int().nonnegative(), costs: z.array(costRow) }),
});
export type InventoryAnalyticsResponse = z.infer<typeof inventoryAnalyticsResponseSchema>;
