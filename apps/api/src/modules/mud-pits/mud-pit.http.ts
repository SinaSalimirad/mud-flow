import type { MudPitConfiguration } from "validation";
import type { ConfigurationRecord } from "./mud-pit.query";
import type { findById } from "./mud-pit.service";

export function serializeConfiguration(record: ConfigurationRecord) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
  };
}

export function serializeMudPitConfiguration(record: Awaited<ReturnType<typeof findById>>): MudPitConfiguration {
  const { pits, successor_id, ...configuration } = record;
  return {
    ...serializeConfiguration(configuration),
    successor_id,
    pits: pits.map(({ id: _id, configuration_id: _configuration, position: _position, ...item }) => item),
  };
}
