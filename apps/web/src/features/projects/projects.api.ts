import { queryOptions } from "@tanstack/react-query";
import {
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectUpdate,
  projectListResponseSchema,
  projectSelectSchema,
} from "validation";
import { getApi, readResponse } from "@/lib/api-client";

export const projectKeys = {
  all: ["projects"] as const,
  list: (input: ProjectListQuery) => ["projects", "list", input] as const,
  detail: (projectId: string) => ["projects", "detail", projectId] as const,
};

export const projectApi = {
  list: (input: ProjectListQuery) =>
    queryOptions({
      queryKey: projectKeys.list(input),
      queryFn: async () =>
        readResponse(
          await getApi().api.v1.projects.get({ query: input }),
          projectListResponseSchema,
        ),
    }),
  detail: (projectId: string) =>
    queryOptions({
      queryKey: projectKeys.detail(projectId),
      queryFn: async () =>
        readResponse(
          await getApi().api.v1.projects({ projectId }).get(),
          projectSelectSchema,
        ),
    }),
  create: async (body: ProjectCreate) =>
    readResponse(
      await getApi().api.v1.projects.post(body),
      projectSelectSchema,
    ),
  update: async (projectId: string, body: ProjectUpdate) =>
    readResponse(
      await getApi().api.v1.projects({ projectId }).patch(body),
      projectSelectSchema,
    ),
  archive: async (projectId: string) =>
    readResponse(
      await getApi().api.v1.projects({ projectId }).archive.post(undefined),
      projectSelectSchema,
    ),
  restore: async (projectId: string) =>
    readResponse(
      await getApi().api.v1.projects({ projectId }).restore.post(undefined),
      projectSelectSchema,
    ),
};
