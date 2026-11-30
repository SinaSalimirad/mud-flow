import { Elysia } from "elysia";
import { wellListQuerySchema, wellListResponseSchema } from "validation";
import * as service from "./well.service";

export const wellsController = new Elysia({
  name: "wells-controller",
  prefix: "/wells",
}).get("", ({ query }) => service.findPage(query), {
  query: wellListQuerySchema,
  response: { 200: wellListResponseSchema },
  detail: {
    tags: ["Wells"],
    operationId: "listWells",
    summary: "List wells for workspace selection",
    description:
      "Paginated non-archived wells and projects, optionally filtered by project ID, ordered by well name and ID.",
  },
});
