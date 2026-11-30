import { Elysia } from "elysia";
import {
  wellCreateSchema,
  wellListQuerySchema,
  wellListResponseSchema,
  wellManagementListQuerySchema,
  wellParamsSchema,
  wellUpdateSchema,
} from "validation";
import {
  rejectWellBody,
  serializeWell,
  serializeWellManagementRecord,
  wellConflictSchema,
  wellCreateExample,
  wellHttpArchivedSchema,
  wellHttpErrorResponses,
  wellHttpErrorSchema,
  wellHttpManagementListSchema,
  wellHttpSelectSchema,
  wellUpdateExamples,
} from "./well.http";
import * as service from "./well.service";

export const wellsController = new Elysia({
  name: "wells-controller",
  prefix: "/wells",
})
  .get("", ({ query }) => service.findPage(query), {
    query: wellListQuerySchema,
    response: { 200: wellListResponseSchema, ...wellHttpErrorResponses },
    detail: {
      tags: ["Wells"],
      operationId: "listWells",
      summary: "List wells for workspace selection",
      description:
        "Paginated non-archived wells and projects, optionally filtered by project ID, ordered by well name and ID.",
    },
  })
  .get(
    "/management",
    async ({ query }) => {
      const page = await service.findManagementPage(query);
      return {
        data: page.data.map(serializeWellManagementRecord),
        meta: page.meta,
      };
    },
    {
      query: wellManagementListQuerySchema,
      response: {
        200: wellHttpManagementListSchema,
        ...wellHttpErrorResponses,
      },
      detail: {
        tags: ["Wells"],
        operationId: "listWellsForManagement",
        summary: "List wells for management",
        description:
          "Full Well records with project_name and project_archived_at in a data/meta envelope. page is 1–100000 (default 1); page_size is 1–100 (default 20). Filter by project_id, status, designation, well_type, or rig_type. Case-insensitive search covers Well, Rig, and Project names and treats percent/underscore literally; empty search has no effect. archive is available (default), archived, or all and refers only to the Well. Archived Projects remain visible independently. Ordered by name and ID; metadata includes page, page_size, has_next only. Resource scoping is not tenant authorization.",
      },
    },
  )
  .get(
    "/:wellId",
    async ({ params }) => serializeWell(await service.findById(params.wellId)),
    {
      params: wellParamsSchema,
      response: {
        200: wellHttpSelectSchema,
        404: wellHttpErrorSchema,
        ...wellHttpErrorResponses,
      },
      detail: {
        tags: ["Wells"],
        operationId: "getWell",
        summary: "Get well details",
        description:
          "Read a complete Well by UUID, including archived Wells and Wells under archived Projects. Missing records return 404 WELL_NOT_FOUND. Timestamps are ISO datetime strings; spud_date is a required YYYY-MM-DD string. Nullable water_depth remains a number or null. Stored names are preserved. Legacy rows incompatible with required fields must be corrected before migration; no historical water-depth unit is established by repository evidence.",
      },
    },
  )
  .post(
    "",
    async ({ body, status }) =>
      status(201, serializeWell(await service.create(body))),
    {
      parse: "json",
      body: wellCreateSchema.meta({ examples: [wellCreateExample] }),
      response: {
        201: wellHttpSelectSchema,
        400: wellHttpErrorSchema,
        404: wellHttpErrorSchema,
        409: wellConflictSchema,
        ...wellHttpErrorResponses,
      },
      detail: {
        tags: ["Wells"],
        operationId: "createWell",
        summary: "Create a well",
        description:
          "Required: project_id, name, designation, well_type, rig_name, rig_type, and spud_date (valid YYYY-MM-DD, years 0001–9999). Names are trimmed and must not be blank. water_depth is optional/nullable, finite and non-negative, at most 9999999.99999 with five decimal places; numeric strings are rejected. Only offshore Wells may have a non-null depth; zero is preserved. Historical depth units are unresolved and values are not converted. The Project must exist and be available. Database defaults generate id, pending status, archive state, and timestamps; caller status/metadata and unknown fields are rejected. Exact names are unique within a Project, including archived Wells; names are case-sensitive and may repeat across Projects. No dependent records are created.",
      },
    },
  )
  .patch(
    "/:wellId",
    async ({ params, body }) =>
      serializeWell(await service.update(params.wellId, body)),
    {
      params: wellParamsSchema,
      parse: "json",
      body: wellUpdateSchema.meta({ examples: wellUpdateExamples }),
      response: {
        200: wellHttpSelectSchema,
        400: wellHttpErrorSchema,
        404: wellHttpErrorSchema,
        409: wellConflictSchema,
        ...wellHttpErrorResponses,
      },
      detail: {
        tags: ["Wells"],
        operationId: "updateWell",
        summary: "Update a well",
        description:
          "Partial update of mutable Well fields. Omitted/undefined fields retain stored values; explicit null clears water_depth only. spud_date remains required and cannot be cleared. Empty/unknown fields and immutable id, project_id, archived_at, created_at, updated_at are rejected. Services lock Project then Well and validate complete merged state. Switching offshore to onshore requires explicitly clearing an existing depth; engineering data is never silently erased. Status has no transition rules. Archived Project/Well writes and duplicate names return 409; invalid merged data returns 422 INVALID_WELL.",
      },
    },
  )
  .post(
    "/:wellId/archive",
    async ({ params }) => serializeWell(await service.archive(params.wellId)),
    {
      params: wellParamsSchema,
      parse: "none",
      beforeHandle: rejectWellBody,
      response: {
        200: wellHttpArchivedSchema,
        400: wellHttpErrorSchema,
        404: wellHttpErrorSchema,
        409: wellConflictSchema,
        ...wellHttpErrorResponses,
      },
      detail: {
        tags: ["Wells"],
        operationId: "archiveWell",
        summary: "Archive a well",
        description:
          "Bodyless idempotent lifecycle operation; any non-empty body returns 400 BAD_REQUEST. The parent Project must be available. Services acquire Project FOR SHARE then Well FOR UPDATE, coordinated with dependent mutations. Repeated archive returns the original record without changing archived_at or updated_at. Status, Project identity, and all engineering records are preserved. The name remains reserved. Archived Projects return 409 PROJECT_ARCHIVED.",
      },
    },
  )
  .post(
    "/:wellId/restore",
    async ({ params }) => serializeWell(await service.restore(params.wellId)),
    {
      params: wellParamsSchema,
      parse: "none",
      beforeHandle: rejectWellBody,
      response: {
        200: wellHttpSelectSchema,
        400: wellHttpErrorSchema,
        404: wellHttpErrorSchema,
        409: wellConflictSchema,
        ...wellHttpErrorResponses,
      },
      detail: {
        tags: ["Wells"],
        operationId: "restoreWell",
        summary: "Restore a well",
        description:
          "Bodyless idempotent lifecycle operation; any non-empty body returns 400 BAD_REQUEST. Clears only the Well archive state under Project FOR SHARE then Well FOR UPDATE. Repeated restore returns the available record without changing updated_at. Status and dependent data are preserved. An archived Project must be restored first; this operation never restores its Project and returns 409 PROJECT_ARCHIVED when blocked.",
      },
    },
  );
