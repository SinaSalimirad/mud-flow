import { afterEach, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, render } from "@testing-library/react";
import { router } from "../src/router";

const clients = new Set<QueryClient>();
afterEach(() => {
  cleanup();
  for (const client of clients) client.clear();
  clients.clear();
});

type RecordRow = Record<string, unknown> & { id: string };
export const demoWell = {
  id: "d3500000-0000-4000-8000-000000000002",
  name: "DEMO-01",
  project_name: "Demo project",
};
const timestamp = "2026-11-30T00:00:00.000Z";

function mutateCollection(
  rows: RecordRow[],
  id: string,
  method: string,
  body: Record<string, unknown>,
) {
  if (method === "POST") {
    const row = {
      ...body,
      id: crypto.randomUUID(),
      well_id: demoWell.id,
      created_at: timestamp,
      updated_at: timestamp,
    };
    rows.push(row);
    return Response.json(row, { status: 201 });
  }
  const index = rows.findIndex((row) => row.id === id);
  const row = rows[index];
  if (!row) throw new Error(`Missing test record: ${id}`);
  if (method === "PATCH") {
    const updated = { ...row, ...body };
    rows[index] = updated;
    return Response.json(updated);
  }
  if (method === "DELETE") {
    rows.splice(index, 1);
    return new Response(null, { status: 204 });
  }
  throw new Error(`Unexpected test method: ${method}`);
}

export function workspaceFixture() {
  const collections = new Map<string, RecordRow[]>([
    ["geometry/intervals", []],
    ["geometry/program-sections", []],
    ["survey-stations", []],
  ]);
  const requests: {
    method: string;
    path: string;
    body: Record<string, unknown>;
  }[] = [];
  let failNextSave = false;
  const fetch = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(
      async (
        input: Parameters<typeof globalThis.fetch>[0],
        init?: Parameters<typeof globalThis.fetch>[1],
      ) => {
        const url = new URL(String(input));
        const method = init?.method ?? "GET";
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<
          string,
          unknown
        >;
        requests.push({ method, path: url.pathname, body });
        if (url.pathname === "/api/v1/wells")
          return Response.json({
            data: [demoWell],
            meta: { page: 1, page_size: 20, has_next: false },
          });
        const path = url.pathname.replace(`/api/v1/wells/${demoWell.id}/`, "");
        const resource = [...collections.keys()].find(
          (key) => path === key || path.startsWith(`${key}/`),
        );
        if (!resource)
          throw new Error(`Unexpected test API path: ${url.pathname}`);
        const rows = collections.get(resource) ?? [];
        const id = path.slice(resource.length + 1);
        if (method === "GET")
          return Response.json(id ? rows.find((row) => row.id === id) : rows);
        if (failNextSave) {
          failNextSave = false;
          return Response.json(
            { code: "INVALID_RECORD", message: "Save rejected." },
            { status: 422 },
          );
        }
        return mutateCollection(rows, id, method, body);
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  );
  return {
    collections,
    requests,
    rejectNextSave: () => {
      failNextSave = true;
    },
    restore: () => fetch.mockRestore(),
  };
}

export async function renderWorkspace(path = "/") {
  const appRouter = createRouter({
    routeTree: router.routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  clients.add(client);
  await appRouter.load();
  let rendered: ReturnType<typeof render> | undefined;
  await act(async () => {
    rendered = render(
      <QueryClientProvider client={client}>
        <RouterProvider router={appRouter} />
      </QueryClientProvider>,
    );
  });
  if (!rendered) throw new Error("Workspace did not render");
  return { ...rendered, router: appRouter, client };
}
