import { expect } from "bun:test";
import { drizzle } from "drizzle-orm/node-postgres";
import type { z } from "zod";
import { wellboreHttpErrorSchema } from "../../wellbore.http";
import { openGuardedTestPool, testDatabaseConfig } from "../test-database";

/** Each E2E file runs in its own process with the real app and the guarded default database client. */
export async function openE2EContext() {
  const config = testDatabaseConfig();
  if (process.env.DATABASE_URL !== config.url)
    throw new Error(
      "Run E2E tests through test:e2e so application imports use the dedicated test target.",
    );
  const pool = await openGuardedTestPool();
  try {
    const { env } = await import("../../../../config/env");
    if (env.DATABASE_URL !== config.url)
      throw new Error(
        "A previously cached application environment targets a different database. Run E2E files in isolated processes.",
      );
    const { app } = await import("../../../../app");
    const { closeDb } = await import("../../../../db");
    return {
      app,
      database: drizzle(pool, { casing: "snake_case" }),
      request: (path: string, method = "GET", body?: unknown) =>
        app.handle(
          new Request(`http://localhost${path}`, {
            method,
            ...(body === undefined
              ? {}
              : {
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(body),
                }),
          }),
        ),
      close: async () => {
        try {
          await closeDb();
        } finally {
          await pool.end();
        }
      },
    };
  } catch (error) {
    await pool.end();
    throw error;
  }
}
export type E2EContext = Awaited<ReturnType<typeof openE2EContext>>;

export function resourcePath(wellId: string, resource: string) {
  return `/api/v1/wells/${wellId}/${resource}`;
}

export async function parsedResponse<T extends z.ZodType>(
  response: Response,
  status: number,
  schema: T,
): Promise<z.output<T>> {
  expect(response.status).toBe(status);
  return schema.parse(await response.json());
}

export async function errorResponse(
  response: Response,
  status: number,
  code?: string,
) {
  const error = await parsedResponse(response, status, wellboreHttpErrorSchema);
  if (code) expect(error.code).toBe(code);
  expect(error.message).not.toMatch(
    /SELECT |INSERT INTO |UPDATE "|node_modules|23505|23503|_uidx|_wells_id_fk/,
  );
  return error;
}

export const geometryInput = {
  section_type: "liner" as const,
  top_md_m: 1000,
  bottom_md_m: 2000,
  outer_diameter_inch: 9.625,
  bore_diameter_inch: 8.625,
  linear_weight_lb_ft: 47,
  grade: "P110",
};
export const programInput = {
  planned_hole_diameter_inch: 12.25,
  planned_casing_od_inch: 9.625,
  planned_section_td_m: 2300,
};
export const surveyInput = {
  md_m: 1500,
  inclination_deg: 35.125,
  azimuth_deg: 45,
};
