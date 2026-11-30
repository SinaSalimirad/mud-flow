import { sql } from "drizzle-orm";
import { check, date, foreignKey, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { type DailyReportPayload, type DailyReportSnapshot, dailyReportStatuses } from "validation";
import { id, timestamps } from "./_shared/columns";
import { wells } from "./well.schema";

export const dailyReportStatus = pgEnum("daily_report_status", dailyReportStatuses);
export const dailyReports = pgTable("daily_reports", {
  ...id,
  well_id: uuid().notNull(),
  report_date: date({ mode: "string" }).notNull(),
  report_no: integer().notNull(),
  status: dailyReportStatus().notNull().default("draft"),
  version: integer().notNull().default(1),
  payload: jsonb().$type<DailyReportPayload>().notNull(),
  snapshot: jsonb().$type<DailyReportSnapshot>().notNull(),
  review_note: text(),
  finalized_at: timestamp({ withTimezone: true }),
  ...timestamps,
}, (table) => [
  foreignKey({ name: "dmr_well_fk", columns: [table.well_id], foreignColumns: [wells.id] }),
  unique("dmr_well_date_unique").on(table.well_id, table.report_date),
  unique("dmr_well_number_unique").on(table.well_id, table.report_no),
  check("dmr_number_valid", sql`${table.report_no} BETWEEN 1 AND 1000000`),
  check("dmr_version_valid", sql`${table.version} > 0`),
  check("dmr_payload_object", sql`jsonb_typeof(${table.payload}) = 'object'`),
  check("dmr_snapshot_object", sql`jsonb_typeof(${table.snapshot}) = 'object'`),
  check("dmr_final_state", sql`(${table.status} = 'draft' AND ${table.finalized_at} IS NULL AND ${table.review_note} IS NULL) OR (${table.status} = 'finalized' AND ${table.finalized_at} IS NOT NULL AND ${table.review_note} IS NOT NULL AND ${table.review_note} ~ '[^[:space:]]')`),
]);
