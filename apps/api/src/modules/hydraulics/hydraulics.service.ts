import { asc, eq } from "drizzle-orm";
import { calculateHydraulics } from "engineering";
import { type HydraulicsPreview, drillStringCreateSchema, mudPropertyConfigurationCreateSchema, pumpConfigurationCreateSchema } from "validation";
import { db } from "../../db";
import { wellboreGeometryIntervals } from "../../db/schema";
import { DomainError } from "../../lib/errors/domain-error";
import { serializeDrillString } from "../drill-string/drill-string.http";
import { findById as findString } from "../drill-string/drill-string.service";
import { serializePumpConfiguration } from "../pumps/pump.http";
import { findById as findPumps } from "../pumps/pump.service";
import { serializeMudPropertyConfiguration } from "../mud-properties/mud-property.http";
import { findById as findMud } from "../mud-properties/mud-property.service";

const MAX_GEOMETRY_INTERVALS = 500;

export async function preview(wellId: string, selection: HydraulicsPreview) {
  return db.transaction(async (tx) => {
    const string = serializeDrillString(await findString(wellId, selection.drill_string_id, tx));
    const pump = serializePumpConfiguration(await findPumps(wellId, selection.pump_configuration_id, tx));
    const mud = serializeMudPropertyConfiguration(await findMud(wellId, selection.mud_property_configuration_id, tx));
    const sample = mud.samples[selection.sample_position - 1];
    if (!sample) throw new DomainError("INVALID_HYDRAULICS", "Select an existing sample in the chosen configuration.");
    const geometry = await tx.select().from(wellboreGeometryIntervals)
      .where(eq(wellboreGeometryIntervals.well_id, wellId))
      .orderBy(asc(wellboreGeometryIntervals.top_md_m), asc(wellboreGeometryIntervals.id))
      .limit(MAX_GEOMETRY_INTERVALS + 1);
    if (geometry.length > MAX_GEOMETRY_INTERVALS)
      throw new DomainError("INVALID_HYDRAULICS", "Geometry exceeds the supported preview size; no truncated result is returned.");
    const validatedMud = mudPropertyConfigurationCreateSchema.parse({ name: mud.name, description: mud.description, samples: mud.samples });
    const validatedSample = validatedMud.samples[selection.sample_position - 1];
    if (!validatedSample) throw new DomainError("INVALID_HYDRAULICS", "Sample not found.");
    const result = calculateHydraulics({
      selection,
      drill_string: drillStringCreateSchema.parse({ name: string.name, description: string.description, reference_length_m: string.reference_length_m,
        downhole_pressure_loss_psi: string.downhole_pressure_loss_psi, components: string.components, bit: string.bit }),
      pumps: pumpConfigurationCreateSchema.parse({ name: pump.name, description: pump.description,
        standpipe_pressure_psi: pump.standpipe_pressure_psi, pumps: pump.pumps }),
      sample: validatedSample, geometry,
    });
    return { ...result, selection, well_id: wellId, calculated_at: new Date().toISOString(),
      source: { drill_string_name: string.name, drill_string_revision: string.revision, pump_name: pump.name, pump_revision: pump.revision,
        mud_name: mud.name, mud_revision: mud.revision, sample_name: sample.name, sample_date: sample.sample_date, sample_time: sample.sample_time,
        geometry_interval_count: geometry.length } };
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}
