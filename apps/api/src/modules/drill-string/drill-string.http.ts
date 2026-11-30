import type { DrillString } from "validation";
import type { ConfigurationRecord } from "./drill-string.query";
import type { findById } from "./drill-string.service";

export function serializeConfiguration(record: ConfigurationRecord) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
  };
}

export function serializeDrillString(record: Awaited<ReturnType<typeof findById>>): DrillString {
  const { components, bit, successor_id, ...configuration } = record;
  return {
    ...serializeConfiguration(configuration),
    successor_id,
    components: components.map((component) => ({
      name: component.name,
      tool_type: component.tool_type,
      is_bha: component.is_bha,
      length_mode: component.length_mode,
      length_m: component.length_m,
      geometry_mode: component.geometry_mode,
      outer_diameter_inch: component.outer_diameter_inch,
      inner_diameter_inch: component.inner_diameter_inch,
    })),
    bit: bit ? {
      bit_type: bit.bit_type,
      bit_size_inch: bit.bit_size_inch,
      manufacturer: bit.manufacturer,
      known_tfa_in2: bit.known_tfa_in2,
      nozzles: bit.nozzles.map((nozzle) => ({
        size_32nd_inch: nozzle.size_32nd_inch,
        quantity: nozzle.quantity,
      })),
    } : null,
  };
}
