import { eq, DrizzleQueryError } from "drizzle-orm";
import { DatabaseError } from "pg";
import type { z } from "zod";
import type { DailyReportCreate, DailyReportPage, dailyReportUpdateSchema, dailyReportFinalizeSchema } from "validation";
import { db, type Transaction } from "../../db";
import { dailyReports } from "../../db/schema";
import { DomainError } from "../../lib/errors/domain-error";
import { requireWell, requireWritableWell } from "../wellbore/wellbore.service-helpers";
import { paginate } from "../inventory/inventory.service";
import * as query from "./daily-report.query";
import { captureSnapshot } from "./report-snapshot";

function serialize<T extends { created_at: Date; updated_at: Date; finalized_at: Date | null }>(record: T) {
  return { ...record, created_at: record.created_at.toISOString(), updated_at: record.updated_at.toISOString(), finalized_at: record.finalized_at?.toISOString() ?? null };
}

function conflict() {
  return new DomainError("DAILY_REPORT_CONFLICT", "Report date or number already exists, or the draft changed. Reload before retrying.");
}
async function write<T>(operation: (tx: Transaction) => Promise<T>) {
  try {
    return await db.transaction(operation, { isolationLevel: "repeatable read" });
  } catch (error) {
    const cause = error instanceof DrizzleQueryError ? error.cause : error;
    if (cause instanceof DatabaseError && (cause.code === "40001" || (cause.code === "23505" && cause.table === "daily_reports"))) throw conflict();
    throw error;
  }
}
async function requireDraft(wellId: string, id: string, version: number, tx: Transaction) {
  await requireWritableWell(wellId, tx);
  const row = await query.findReport(wellId, id, tx, true);
  if (!row) throw new DomainError("DAILY_REPORT_NOT_FOUND", "Daily report not found.");
  if (row.status !== "draft" || row.version !== version) throw conflict();
  return row;
}

export async function list(wellId: string, input: DailyReportPage) {
  await requireWell(wellId, db);
  const result = paginate(await query.findPage(wellId, input), input);
  return { ...result, data: result.data.map(serialize) };
}
export async function detail(wellId: string, id: string) {
  await requireWell(wellId, db);
  const row = await query.findReport(wellId, id);
  if (!row) throw new DomainError("DAILY_REPORT_NOT_FOUND", "Daily report not found.");
  return serialize(row);
}
export function create(wellId: string, input: DailyReportCreate) {
  return write(async (tx) => {
    await requireWritableWell(wellId, tx);
    const snapshot = await captureSnapshot(wellId, input.report_date, input.payload, tx);
    const [row] = await tx.insert(dailyReports).values({ ...input, well_id: wellId, snapshot }).returning();
    if (!row) throw new Error("Report insert returned no row.");
    return serialize(row);
  });
}
export function update(wellId: string, id: string, input: z.infer<typeof dailyReportUpdateSchema>) {
  return write(async (tx) => {
    const previous = await requireDraft(wellId, id, input.expected_version, tx);
    const snapshot = await captureSnapshot(wellId, previous.report_date, input.payload, tx);
    const [row] = await tx.update(dailyReports).set({ payload: input.payload, snapshot, version: previous.version + 1 })
      .where(eq(dailyReports.id, previous.id)).returning();
    if (!row) throw new Error("Report update returned no row.");
    return serialize(row);
  });
}
export function finalize(wellId: string, id: string, input: z.infer<typeof dailyReportFinalizeSchema>) {
  return write(async (tx) => {
    const previous = await requireDraft(wellId, id, input.expected_version, tx);
    if (!input.acknowledged) throw new DomainError("INVALID_DAILY_REPORT", "Review the captured draft before finalizing.");
    // Freeze the exact reviewed capture. Never silently recalculate at finalization.
    const [row] = await tx.update(dailyReports).set({ status: "finalized", version: previous.version + 1, finalized_at: new Date(), review_note: input.review_note })
      .where(eq(dailyReports.id, previous.id)).returning();
    if (!row) throw new Error("Report finalization returned no row.");
    return serialize(row);
  });
}
