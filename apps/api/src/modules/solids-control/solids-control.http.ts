import type { SolidsControlConfiguration } from "validation";
import type { ConfigurationRecord } from "./solids-control.query";
import type { findById } from "./solids-control.service";

export function serializeConfiguration(record: ConfigurationRecord) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
  };
}

export function serializeSolidsControlConfiguration(record: Awaited<ReturnType<typeof findById>>): SolidsControlConfiguration {
  const { equipment, successor_id, ...configuration } = record;
  return {
    ...serializeConfiguration(configuration),
    successor_id,
    equipment: equipment.map(({ id: _id, configuration_id: _configuration, position: _position, ...item }) => item),
  };
}
