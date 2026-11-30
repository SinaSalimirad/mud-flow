import type { PumpConfiguration } from "validation";
import type { ConfigurationRecord } from "./pump.query";
import type { findById } from "./pump.service";

export function serializeConfiguration(record: ConfigurationRecord) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
  };
}

export function serializePumpConfiguration(record: Awaited<ReturnType<typeof findById>>): PumpConfiguration {
  const { pumps, successor_id, ...configuration } = record;
  return {
    ...serializeConfiguration(configuration),
    successor_id,
    pumps: pumps.map(({ id: _id, configuration_id: _configuration, position: _position, ...pump }) => pump),
  };
}
