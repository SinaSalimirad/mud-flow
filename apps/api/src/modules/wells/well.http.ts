import { ParseError } from "elysia";
import {
  type WellCreate,
  type WellSelect,
  type WellUpdate,
  wellManagementListResponseSchema,
  wellSelectSchema,
} from "validation";
import { z } from "zod";

export const wellHttpErrorSchema = z.strictObject({
  code: z.string(),
  message: z.string(),
});
export const wellHttpErrorResponses = {
  422: wellHttpErrorSchema,
  500: wellHttpErrorSchema,
};
export const wellConflictSchema = wellHttpErrorSchema.meta({
  examples: [
    {
      code: "DUPLICATE_WELL_NAME",
      message: "A well with this name already exists in the project.",
    },
    {
      code: "PROJECT_ARCHIVED",
      message: "Archived projects cannot be modified.",
    },
    { code: "WELL_ARCHIVED", message: "Archived wells cannot be modified." },
  ],
});

export const wellCreateExample = {
  project_id: "550e8400-e29b-41d4-a716-446655440001",
  name: "PYW-24ST1",
  designation: "development",
  well_type: "directional",
  rig_name: "GPTK-G2",
  rig_type: "onshore",
  spud_date: "2026-07-28",
  water_depth: null,
} satisfies WellCreate;
export const wellUpdateExamples = [
  { status: "active", rig_name: "Rig 02" },
  { rig_type: "onshore", water_depth: null },
] satisfies WellUpdate[];
const wellExample = {
  ...wellCreateExample,
  id: "550e8400-e29b-41d4-a716-446655440002",
  status: "pending",
  archived_at: null,
  created_at: "2026-07-28T08:00:00.000Z",
  updated_at: "2026-07-28T08:00:00.000Z",
} satisfies WellSelect;
export const wellHttpSelectSchema = wellSelectSchema.meta({
  examples: [wellExample],
});
export const wellHttpArchivedSchema = wellSelectSchema.meta({
  examples: [
    {
      ...wellExample,
      archived_at: "2026-11-30T08:00:00.000Z",
      updated_at: "2026-11-30T08:00:00.000Z",
    },
  ],
});
export const wellHttpManagementListSchema =
  wellManagementListResponseSchema.meta({
    examples: [
      {
        data: [
          {
            ...wellExample,
            project_name: "Illustrative project",
            project_archived_at: "2026-11-30T08:00:00.000Z",
          },
        ],
        meta: { page: 1, page_size: 20, has_next: false },
      },
    ],
  });

export function serializeWell<
  T extends { created_at: Date; updated_at: Date; archived_at: Date | null },
>(record: T) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
    archived_at: record.archived_at?.toISOString() ?? null,
  };
}
export function serializeWellManagementRecord<
  T extends {
    created_at: Date;
    updated_at: Date;
    archived_at: Date | null;
    project_archived_at: Date | null;
  },
>(record: T) {
  return {
    ...serializeWell(record),
    project_archived_at: record.project_archived_at?.toISOString() ?? null,
  };
}

/** Raw-body validation pairs with parse: "none"; lifecycle operations accept no payload bytes. */
export async function rejectWellBody({ request }: { request: Request }) {
  if ((await request.arrayBuffer()).byteLength > 0) throw new ParseError();
}
