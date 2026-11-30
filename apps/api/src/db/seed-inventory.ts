import { and, eq, inArray } from "drizzle-orm";
import { calculateFinalStock } from "engineering";
import { inventoryMovementCreateSchema } from "validation";
import { DomainError } from "../lib/errors/domain-error";
import { requireWritableWell } from "../modules/wellbore/wellbore.service-helpers";
import { db, type Transaction } from "./index";
import { inventoryMovements, inventoryProducts, wellboreGeometryProgramSections as sections } from "./schema";
import { demoWellId } from "./seed-data";
import { demoInventoryProducts } from "./seed-inventory-data";

// Fictional dates, section assignments and prices for demonstrating analytics.
// If a demo program section is missing or changed, leave its assignment unknown.
async function seedMovements(tx: Transaction, productId: string) {
  const planned = await tx.select().from(sections).where(and(eq(sections.well_id, demoWellId), inArray(sections.planned_section_td_m, [3000, 3800]))).for("share");
  const first = planned.find((row) => row.planned_section_td_m === 3000 && row.planned_hole_diameter_inch === 12.25);
  const second = planned.find((row) => row.planned_section_td_m === 3800 && row.planned_hole_diameter_inch === 8.5);
  const rows = [
    { report_date: "2026-07-31", section: first, received: 15, used: 0, backload: 0, unit_price: null, currency: null },
    { report_date: "2026-08-01", section: first, received: 0, used: 10, backload: 0, unit_price: 100, currency: "USD" },
    { report_date: "2026-08-01", section: second, received: 0, used: 7, backload: 0, unit_price: null, currency: null },
    { report_date: "2026-08-02", section: undefined, received: 0, used: 2, backload: 1, unit_price: 90, currency: "EUR" },
  ];
  let opening = 110;
  let previousId: string | null = null;
  let previousDate = "";
  let sequence = 0;
  for (const { section, ...row } of rows) {
    sequence = row.report_date === previousDate ? sequence + 1 : 1;
    const input = inventoryMovementCreateSchema.parse({
      ...row, product_id: productId, initial_stock: previousId === null ? opening : null,
      expected_previous_id: previousId, section_id: section?.id ?? null,
      note: "Fictional analytics demo",
    });
    const final = calculateFinalStock(opening, input.received, input.used, input.backload);
    if (final === null) throw new Error("Invalid demo stock.");
    const { expected_previous_id: _previous, ...movement } = input;
    const [created] = await tx.insert(inventoryMovements).values({
      ...movement, initial_stock: opening, well_id: demoWellId, sequence,
      section_label: section ? `${section.planned_hole_diameter_inch} in · TD ${section.planned_section_td_m} m` : null,
    }).returning({ id: inventoryMovements.id });
    if (!created) throw new Error("Demo movement insert failed.");
    opening = final;
    previousId = created.id;
    previousDate = row.report_date;
  }
}

export async function seedInventory() {
  try {
    return await db.transaction(async (tx) => {
      await requireWritableWell(demoWellId, tx);
      const created = await tx.insert(inventoryProducts).values(demoInventoryProducts.map((product) => ({ ...product, well_id: demoWellId })))
        .onConflictDoNothing({ target: [inventoryProducts.well_id, inventoryProducts.code] }).returning({ id: inventoryProducts.id, code: inventoryProducts.code });
      // Only seed movements for a newly created product; never overwrite existing ledgers.
      const barite = created.find((product) => product.code === "DEMO-P01");
      if (barite) await seedMovements(tx, barite.id);
      return created.length;
    });
  } catch (error) {
    if (error instanceof DomainError && ["WELL_ARCHIVED", "PROJECT_ARCHIVED", "WELL_NOT_FOUND", "PROJECT_NOT_FOUND"].includes(error.code)) return 0;
    throw error;
  }
}
