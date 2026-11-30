import { and, desc, eq } from "drizzle-orm";
import type { DailyReportPage } from "validation";
import { db, type Transaction } from "../../db";
import { dailyReports } from "../../db/schema";

export type DailyReportRecord = typeof dailyReports.$inferSelect;
const summary = { id: dailyReports.id, well_id: dailyReports.well_id, report_date: dailyReports.report_date,
  report_no: dailyReports.report_no, status: dailyReports.status, version: dailyReports.version,
  created_at: dailyReports.created_at, updated_at: dailyReports.updated_at, finalized_at: dailyReports.finalized_at };

export function findPage(wellId: string, input: DailyReportPage) {
  return db.select(summary).from(dailyReports).where(and(eq(dailyReports.well_id, wellId), input.status ? eq(dailyReports.status, input.status) : undefined))
    .orderBy(desc(dailyReports.report_date)).limit(input.page_size + 1).offset((input.page - 1) * input.page_size);
}

export async function findReport(wellId: string, reportId: string, tx?: Transaction, lock = false) {
  const request = (tx ?? db).select().from(dailyReports).where(and(eq(dailyReports.well_id, wellId), eq(dailyReports.id, reportId))).limit(1);
  const [row] = await (lock ? request.for("update") : request);
  return row;
}
