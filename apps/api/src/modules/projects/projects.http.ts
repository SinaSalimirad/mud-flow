import { ParseError } from "elysia";
import {
  type ProjectCreate,
  type ProjectSelect,
  type ProjectUpdate,
  projectListResponseSchema,
  projectSelectSchema,
} from "validation";
import { z } from "zod";

export const projectHttpErrorSchema = z.strictObject({
  code: z.string(),
  message: z.string(),
});
export const projectHttpErrorResponses = {
  422: projectHttpErrorSchema,
  500: projectHttpErrorSchema,
};
export const projectArchivedErrorSchema = projectHttpErrorSchema.meta({
  examples: [
    {
      code: "PROJECT_ARCHIVED",
      message: "Archived projects cannot be modified.",
    },
  ],
});

export const projectCreateExample = {
  organizationId: "550e8400-e29b-41d4-a716-446655440000",
  name: "West Paydar Drilling Campaign",
  field: "West Paydar",
  description: "Drilling fluid services",
  startDate: "2026-07-28",
  endDate: "2026-12-31",
  currency: "USD",
} satisfies ProjectCreate;

export const projectUpdateExamples = [
  { status: "active", endDate: "2027-01-31" },
  { description: null, endDate: null },
] satisfies ProjectUpdate[];

const projectExample = {
  ...projectCreateExample,
  id: "550e8400-e29b-41d4-a716-446655440001",
  status: "pending",
  archived_at: null,
  created_at: "2026-07-01T08:00:00.000Z",
  updated_at: "2026-07-01T08:00:00.000Z",
} satisfies ProjectSelect;

export const projectHttpSelectSchema = projectSelectSchema.meta({
  examples: [projectExample],
});
export const projectHttpArchivedSchema = projectSelectSchema.meta({
  examples: [
    {
      ...projectExample,
      archived_at: "2027-02-01T08:00:00.000Z",
      updated_at: "2027-02-01T08:00:00.000Z",
    } satisfies ProjectSelect,
  ],
});
export const projectHttpListSchema = projectListResponseSchema.meta({
  examples: [
    {
      data: [projectExample],
      meta: { page: 1, page_size: 20, has_next: false },
    },
  ],
});

export function serializeProject<
  T extends { created_at: Date; updated_at: Date; archived_at: Date | null },
>(record: T) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
    archived_at: record.archived_at?.toISOString() ?? null,
  };
}

/** Used with parse: "none" so every non-empty body is rejected, regardless of content type. */
export async function rejectProjectBody({ request }: { request: Request }) {
  if ((await request.arrayBuffer()).byteLength > 0) throw new ParseError();
}
