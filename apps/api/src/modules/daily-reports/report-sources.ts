import { and, asc, eq } from "drizzle-orm";
import type { DailyReportPayload } from "validation";
import type { Transaction } from "../../db";
import { projects, wells, wellboreGeometryIntervals, wellboreGeometryProgramSections, wellboreSurveyStations } from "../../db/schema";
import { DomainError } from "../../lib/errors/domain-error";
import { serializeDrillString } from "../drill-string/drill-string.http";
import { findById as findString } from "../drill-string/drill-string.service";
import { serializePumpConfiguration } from "../pumps/pump.http";
import { findById as findPumps } from "../pumps/pump.service";
import { serializeMudPropertyConfiguration } from "../mud-properties/mud-property.http";
import { findById as findMud } from "../mud-properties/mud-property.service";
import { serializeMudPitConfiguration } from "../mud-pits/mud-pit.http";
import { findById as findPits } from "../mud-pits/mud-pit.service";
import { serializeSolidsControlConfiguration } from "../solids-control/solids-control.http";
import { findById as findSolids } from "../solids-control/solids-control.service";

function serialize<T extends { created_at: Date; updated_at: Date }>(row: T) {
  return { ...row, created_at: row.created_at.toISOString(), updated_at: row.updated_at.toISOString() };
}

export async function captureSources(wellId: string, input: DailyReportPayload, tx: Transaction) {
  const [parent] = await tx.select({ well: wells, project: projects }).from(wells)
    .innerJoin(projects, eq(projects.id, wells.project_id)).where(eq(wells.id, wellId)).limit(1);
  if (!parent) throw new DomainError("WELL_NOT_FOUND", "Well not found.");
  const intervals = await tx.select().from(wellboreGeometryIntervals).where(eq(wellboreGeometryIntervals.well_id, wellId))
    .orderBy(asc(wellboreGeometryIntervals.top_md_m), asc(wellboreGeometryIntervals.id)).limit(501);
  const stations = await tx.select().from(wellboreSurveyStations).where(eq(wellboreSurveyStations.well_id, wellId))
    .orderBy(asc(wellboreSurveyStations.md_m)).limit(2001);
  if (intervals.length > 500 || stations.length > 2000)
    throw new DomainError("INVALID_DAILY_REPORT", "Geometry or survey exceeds snapshot capacity.");
  const [section] = input.section_id ? await tx.select().from(wellboreGeometryProgramSections)
    .where(and(eq(wellboreGeometryProgramSections.well_id, wellId), eq(wellboreGeometryProgramSections.id, input.section_id))).limit(1) : [];
  if (input.section_id && !section) throw new DomainError("GEOMETRY_PROGRAM_SECTION_NOT_FOUND", "Report section not found in this well.");
  return {
    header: { well_name: parent.well.name, project_name: parent.project.name, field: parent.project.field,
      rig_name: parent.well.rig_name, designation: parent.well.designation, spud_date: parent.well.spud_date },
    section: section ? serialize(section) : null,
    geometry: intervals.map(serialize),
    survey: stations.map(serialize),
    drill_string: input.drill_string_id ? serializeDrillString(await findString(wellId, input.drill_string_id, tx)) : null,
    pumps: input.pump_configuration_id ? serializePumpConfiguration(await findPumps(wellId, input.pump_configuration_id, tx)) : null,
    mud: input.mud_property_configuration_id ? serializeMudPropertyConfiguration(await findMud(wellId, input.mud_property_configuration_id, tx)) : null,
    pits: input.mud_pit_configuration_id ? serializeMudPitConfiguration(await findPits(wellId, input.mud_pit_configuration_id, tx)) : null,
    solids: input.solids_control_configuration_id ? serializeSolidsControlConfiguration(await findSolids(wellId, input.solids_control_configuration_id, tx)) : null,
  };
}
