/** Load the app without starting a server or connecting to a database. Services are stubbed per test. */
export async function openControllerTestApp() {
  const previousUrl = process.env.DATABASE_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.DATABASE_URL ??=
    "postgres://unused:unused@127.0.0.1:1/mud_flow_controller_test";
  if (previousNodeEnv === "test") process.env.NODE_ENV = "development";
  try {
    const { app } = await import("../../../app");
    const services = await import("../index");
    return { app, services };
  } finally {
    if (previousUrl === undefined) delete process.env.DATABASE_URL;
    if (previousNodeEnv === "test") process.env.NODE_ENV = previousNodeEnv;
  }
}

export const wellId = "d23a0000-0000-4000-8000-000000000001";
export const recordId = "d23a0000-0000-4000-8000-000000000002";
export const recordMetadata = {
  id: recordId,
  well_id: wellId,
  created_at: new Date("2026-11-29T00:00:00Z"),
  updated_at: new Date("2026-11-29T00:00:00Z"),
};
export function jsonRequest(path: string, method: string, body: unknown) {
  return new Request(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
