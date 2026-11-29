import { cors } from "@elysiajs/cors";
import { Elysia } from "elysia";
import { env } from "./config/env";
import { projectsRoutes } from "./modules/projects/projects.routes";

// App is built separately from the server start so tests can call it without opening a port.
export const app = new Elysia()
  // The web app runs only in the browser, so it calls the API cross-origin.
  .use(cors({ origin: env.WEB_ORIGIN }))
  // Never leak an internal error's message or stack to the client; it still goes to the
  // server log, with the framework's request-scoped error already attached by Elysia.
  .onError(({ code, error, status }) => {
    if (code === "VALIDATION") {
      return status(422, { code: "VALIDATION_ERROR", message: error.message });
    }
    if (code === "NOT_FOUND") return;

    console.error(error);
    return status(500, {
      code: "INTERNAL_ERROR",
      message: "Something went wrong.",
    });
  })
  .get("/health", () => ({
    data: { status: "ok" },
  }))
  .use(projectsRoutes);

// The web app imports only this type (never the runtime code) so Eden can infer every route.
export type App = typeof app;
