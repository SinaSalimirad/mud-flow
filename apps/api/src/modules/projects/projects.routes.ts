import { Elysia } from "elysia";
import {
  projectCreateSchema,
  projectListQuerySchema,
  projectListResponseSchema,
  projectParamsSchema,
  projectSelectSchema,
  projectUpdateSchema,
} from "validation";
import { z } from "zod";
import * as service from "./projects.service";

const errorSchema = z.strictObject({ code: z.string(), message: z.string() });
const errorResponses = {
  400: errorSchema,
  404: errorSchema,
  409: errorSchema,
  422: errorSchema,
  500: errorSchema,
};

function serializeProject<
  T extends { created_at: Date; updated_at: Date; archived_at: Date | null },
>(record: T) {
  return {
    ...record,
    created_at: record.created_at.toISOString(),
    updated_at: record.updated_at.toISOString(),
    archived_at: record.archived_at?.toISOString() ?? null,
  };
}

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
      response: { 200: projectListResponseSchema, ...errorResponses },
      detail: {
        tags: ["Projects"],
        operationId: "listProjects",
        summary: "List non-archived projects",
      },
    },
  )
  .get(
    "/:projectId",
    async ({ params }) =>
      serializeProject(await service.findById(params.projectId)),
    {
      params: projectParamsSchema,
      response: { 200: projectSelectSchema, ...errorResponses },
      detail: {
        tags: ["Projects"],
        operationId: "getProject",
        summary: "Get project details",
      },
    },
  )
  .post(
    "",
    async ({ body, status }) =>
      status(201, serializeProject(await service.create(body))),
    {
      body: projectCreateSchema,
      parse: "json",
      response: { 201: projectSelectSchema, ...errorResponses },
      detail: {
        tags: ["Projects"],
        operationId: "createProject",
        summary: "Create a pending project",
        description:
          "Development only. The caller supplies an organization UUID; organization ownership is not verified.",
      },
    },
  )
  .patch(
    "/:projectId",
    async ({ params, body }) =>
      serializeProject(await service.update(params.projectId, body)),
    {
      params: projectParamsSchema,
      body: projectUpdateSchema,
      parse: "json",
      response: { 200: projectSelectSchema, ...errorResponses },
      detail: {
        tags: ["Projects"],
        operationId: "updateProject",
        summary: "Update a project",
        description:
          "Omitted fields remain unchanged. Null clears optional fields. Organization identity cannot be changed.",
      },
    },
  );
