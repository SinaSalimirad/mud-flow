import { and, eq, or } from "drizzle-orm";
import { dailyReportCreateSchema } from "validation";
import { DomainError } from "../lib/errors/domain-error";
import { captureSnapshot } from "../modules/daily-reports/report-snapshot";
import { requireWritableWell } from "../modules/wellbore/wellbore.service-helpers";
import { db } from "./index";
import { dailyReports, wellboreGeometryProgramSections } from "./schema";
import { demoWellId } from "./seed-data";

const demoPayload = {
  operator: "Demo operator", contractor: "Demo contractor", engineer: "Demo engineer (fictional)",
  current_activity: "Illustrative circulation", bit_depth_m: 4200, hole_td_m: 4200, tvd_m: 3000, drilled_m: 0,
  drill_string_id: "d3500000-0000-4000-8000-000000000032",
  pump_configuration_id: "d3500000-0000-4000-8000-000000000043",
  mud_property_configuration_id: "d3500000-0000-4000-8000-000000000070",
  mud_pit_configuration_id: "d3500000-0000-4000-8000-000000000062",
  solids_control_configuration_id: "d3500000-0000-4000-8000-000000000051",
  hydraulic_sample_position: 3, surface_loss_psi: 0, bit_model: "pdc",
  operations: [{ activity: "Circulation (fictional)", hours: 12, note: "Illustrative duration only." },
    { activity: "Other (fictional)", hours: 12, note: "No operational record imported." }],
  drilling_remarks: "Synthetic development example; all depths and activity must be verified before field use.",
  fluid_remarks: "Illustrative volume accounting, not measured mud balance.",
  next_plan: "Review captured source dates and engineering exceptions.",
  volume: {
    start_bbl: 1000, chemical_bbl: 20, water_bbl: 80, diesel_bbl: 0, received_bbl: 0, returned_bbl: 10,
    dumped_bbl: 0, shakers_bbl: 7, evaporation_bbl: 5, centrifuge_bbl: 0, trip_loss_bbl: 0,
    desander_desilter_bbl: 0, pit_cleaning_bbl: 0, other_bbl: 8, formation_bbl: 0, left_in_hole_bbl: 0,
    end_surface_mud_bbl: 400, end_downhole_mud_bbl: 670,
  },
};

export async function seedDailyReports() {
  try {
    return await db.transaction(async (tx) => {
      await requireWritableWell(demoWellId, tx);
      const [section] = await tx.select({ id: wellboreGeometryProgramSections.id }).from(wellboreGeometryProgramSections)
        .where(and(eq(wellboreGeometryProgramSections.well_id, demoWellId), eq(wellboreGeometryProgramSections.planned_section_td_m, 3800))).limit(1);
      const scenarios = [
        { id: "d3500000-0000-4000-8000-000000000080", date: "2026-08-01", number: 900001, finalized: false },
        { id: "d3500000-0000-4000-8000-000000000081", date: "2026-08-02", number: 900002, finalized: true },
      ];
      let count = 0;
      for (const scenario of scenarios) {
        const [existing] = await tx.select({ id: dailyReports.id }).from(dailyReports)
          .where(and(eq(dailyReports.well_id, demoWellId), or(eq(dailyReports.report_date, scenario.date), eq(dailyReports.report_no, scenario.number)))).limit(1);
        if (existing) continue;
        const input = dailyReportCreateSchema.parse({
          report_date: scenario.date, report_no: scenario.number,
          payload: { ...demoPayload, section_id: section?.id ?? null,
            volume: scenario.finalized ? { ...demoPayload.volume, formation_bbl: null } : demoPayload.volume },
        });
        const snapshot = await captureSnapshot(demoWellId, input.report_date, input.payload, tx);
        const created = await tx.insert(dailyReports).values({
          ...input, id: scenario.id, well_id: demoWellId, snapshot,
          status: scenario.finalized ? "finalized" : "draft", version: scenario.finalized ? 2 : 1,
          finalized_at: scenario.finalized ? new Date() : null,
          review_note: scenario.finalized ? "Synthetic finalized fixture for demonstrating read-only history. Missing data intentionally retained; no approval asserted." : null,
        }).onConflictDoNothing().returning({ id: dailyReports.id });
        count += created.length;
      }
      return count;
    }, { isolationLevel: "repeatable read" });
  } catch (error) {
    if (error instanceof DomainError && ["WELL_ARCHIVED", "PROJECT_ARCHIVED", "WELL_NOT_FOUND", "PROJECT_NOT_FOUND"].includes(error.code)) return 0;
    throw error;
  }
}
