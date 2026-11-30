import type { MudPropertyConfiguration } from "validation";
import type { ConfigurationRecord } from "./mud-property.query";
import type { findById } from "./mud-property.service";

export function serializeConfiguration(record: ConfigurationRecord) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
  };
}

export function serializeMudPropertyConfiguration(record: Awaited<ReturnType<typeof findById>>): MudPropertyConfiguration {
  const { samples, successor_id, ...configuration } = record;
  return {
    ...serializeConfiguration(configuration),
    successor_id,
    samples: samples.map(({ id: _id, configuration_id: _configuration, position: _position, ...item }) => item),
  };
}
