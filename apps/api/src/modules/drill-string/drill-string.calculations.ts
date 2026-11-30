import { calculateAnnularVolume, calculateDrillString } from "engineering";
import { drillStringCreateSchema } from "validation";
import { findManyByWellId } from "../wellbore/geometry/wellbore-geometry-interval.query";
import { serializeDrillString } from "./drill-string.http";
import { findById } from "./drill-string.service";

async function snapshotInput(wellId: string, configurationId: string) {
  const record = serializeDrillString(await findById(wellId, configurationId));
  return drillStringCreateSchema.parse({
    name: record.name,
    description: record.description,
    reference_length_m: record.reference_length_m,
    downhole_pressure_loss_psi: record.downhole_pressure_loss_psi,
    components: record.components,
    bit: record.bit,
  });
}

export async function calculateSnapshot(wellId: string, configurationId: string) {
  return calculateDrillString(await snapshotInput(wellId, configurationId));
}

export async function calculateAnnularPreview(wellId: string, configurationId: string) {
  const input = await snapshotInput(wellId, configurationId);
  const geometry = await findManyByWellId(wellId);
  return calculateAnnularVolume(input, calculateDrillString(input), geometry);
}
