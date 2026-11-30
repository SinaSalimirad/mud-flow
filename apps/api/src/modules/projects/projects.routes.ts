import { Elysia } from "elysia";
import {
  projectCreateSchema,
  projectListQuerySchema,
  projectParamsSchema,
  projectUpdateSchema,
} from "validation";
import {
  projectArchivedErrorSchema,
  projectCreateExample,
  projectHttpArchivedSchema,
  projectHttpErrorResponses,
  projectHttpErrorSchema,
  projectHttpListSchema,
  projectHttpSelectSchema,
  projectUpdateExamples,
  rejectProjectBody,
  serializeProject,
} from "./projects.http";
import * as service from "./projects.service";

/** Controlled development only; resource and organization filtering do not provide authorization. */
export const projectsController = new Elysia({
  name: "projects-controller",
  prefix: "/projects",
})
  .get(
    "",
    async ({ query }) => {
      const page = await service.findPage(query);
      return { data: page.data.map(serializeProject), meta: page.meta };
    },
    {
      query: projectListQuerySchema,
      response: { 200: projectHttpListSchema, ...projectHttpErrorResponses },
      detail: {
        tags: ["Projects"],
        operationId: "listProjects",
        summary: "List projects",
        description:
          "Paginated projects ordered by name and ID. page is 1–100000 (default 1); page_size is 1–100 (default 20). search matches name or oilfield case-insensitively, with literal percent and underscore characters; empty search does not restrict results. status is an exact operational-status filter. organization_id is an optional UUID filter, not authentication, authorization, or tenant isolation. archive accepts available (default), archived, or all. Empty collections return data: [] with page, page_size, and has_next metadata.",
      },
    },
  )
  .get(
    "/:projectId",
    async ({ params }) =>
      serializeProject(await service.findById(params.projectId)),
    {
      params: projectParamsSchema,
      response: {
        200: projectHttpSelectSchema,
        404: projectHttpErrorSchema,
        ...projectHttpErrorResponses,
      },
      detail: {
        tags: ["Projects"],
        operationId: "getProject",
        summary: "Get project details",
        description:
          "Read an available or archived project by UUID. A missing project returns 404 PROJECT_NOT_FOUND. Date-only fields remain YYYY-MM-DD strings or null; timestamps are ISO datetime strings with timezone information, and archived_at is nullable. Stored names, descriptions, and oilfield values are preserved.",
      },
    },
  )
  .post(
    "",
    async ({ body, status }) =>
      status(201, serializeProject(await service.create(body))),
    {
      body: projectCreateSchema.meta({ examples: [projectCreateExample] }),
      parse: "json",
      response: {
        201: projectHttpSelectSchema,
        400: projectHttpErrorSchema,
        ...projectHttpErrorResponses,
      },
      detail: {
        tags: ["Projects"],
        operationId: "createProject",
        summary: "Create a pending project",
        description:
          "Create with required organizationId, name, and field. description, startDate, endDate, and currency are optional and nullable. Dates use YYYY-MM-DD in years 0001–9999; when both exist, endDate must be on or after startDate. Currency accepts exactly three uppercase English letters; format does not guarantee ISO membership. The database supplies id, pending status, null archive state, and timestamps. Server-managed fields, status, and unknown properties are rejected. Duplicate names are permitted. Organization existence and ownership cannot currently be verified; no Wells are created automatically.",
      },
    },
  )
  .patch(
    "/:projectId",
    async ({ params, body }) =>
      serializeProject(await service.update(params.projectId, body)),
    {
      params: projectParamsSchema,
      body: projectUpdateSchema.meta({ examples: projectUpdateExamples }),
      parse: "json",
      response: {
        200: projectHttpSelectSchema,
        400: projectHttpErrorSchema,
        404: projectHttpErrorSchema,
        409: projectArchivedErrorSchema,
        ...projectHttpErrorResponses,
      },
      detail: {
        tags: ["Projects"],
        operationId: "updateProject",
        summary: "Update a project",
        description:
          "Update supplied name, field, description, status, startDate, endDate, or currency. Omitted fields remain unchanged; explicit null clears description, dates, or currency. Empty PATCH objects, unknown fields, and immutable id, organizationId, archived_at, created_at, and updated_at are rejected. The Service validates the complete merged state under a row lock. Date-only rules match creation; status has no transition restrictions. Missing projects return 404 PROJECT_NOT_FOUND, archived projects return 409 PROJECT_ARCHIVED, and invalid data returns 422 INVALID_PROJECT or VALIDATION_ERROR.",
      },
    },
  )
  .post(
    "/:projectId/archive",
    async ({ params }) =>
      serializeProject(await service.archive(params.projectId)),
    {
      params: projectParamsSchema,
      parse: "none",
      beforeHandle: rejectProjectBody,
      response: {
        200: projectHttpArchivedSchema,
        400: projectHttpErrorSchema,
        404: projectHttpErrorSchema,
        ...projectHttpErrorResponses,
      },
      detail: {
        tags: ["Projects"],
        operationId: "archiveProject",
        summary: "Archive a project",
        description:
          "Bodyless, idempotent lifecycle operation. Any non-empty body, including JSON objects or whitespace, returns 400 BAD_REQUEST. The Service archives the Project under an exclusive row lock coordinated with dependent writes. Repeated requests return the existing archived record without changing archived_at or updated_at. Operational status, organization identity, associated Wells, and engineering records remain unchanged. Missing projects return 404 PROJECT_NOT_FOUND; invalid UUIDs return 422 VALIDATION_ERROR.",
      },
    },
  )
  .post(
    "/:projectId/restore",
    async ({ params }) =>
      serializeProject(await service.restore(params.projectId)),
    {
      params: projectParamsSchema,
      parse: "none",
      beforeHandle: rejectProjectBody,
      response: {
        200: projectHttpSelectSchema,
        400: projectHttpErrorSchema,
        404: projectHttpErrorSchema,
        ...projectHttpErrorResponses,
      },
      detail: {
        tags: ["Projects"],
        operationId: "restoreProject",
        summary: "Restore a project",
        description:
          "Bodyless, idempotent lifecycle operation. Any non-empty body, including JSON objects or whitespace, returns 400 BAD_REQUEST. The Service clears archived_at under an exclusive row lock. Repeated requests return the current available record without changing updated_at. Operational status, organization identity, associated Wells, and engineering records remain unchanged; archived Wells are not restored automatically. Missing projects return 404 PROJECT_NOT_FOUND; invalid UUIDs return 422 VALIDATION_ERROR.",
      },
    },
  );
