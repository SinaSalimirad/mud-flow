import { openapi } from "@elysiajs/openapi";
import { z } from "zod";

export const apiDocumentation = openapi({
  path: "/openapi",
  specPath: "/openapi/json",
  // Input mode preserves optional create fields and PATCH semantics in generated request schemas.
  mapJsonSchema: {
    zod: (schema: z.ZodType) => z.toJSONSchema(schema, { io: "input" }),
  },
  documentation: {
    info: {
      title: "MudFlow API",
      version: "1",
      description:
        "Controlled development environments only. Authentication and authorization are not implemented. This API is not ready for public or multi-tenant production access. Single-resource responses are persisted records; paginated collections include data and meta; engineering numbers remain numeric and timestamps are ISO strings.",
    },
    tags: [
      { name: "Daily Mud Reports", description: "Daily draft captures and immutable finalized reports." },
      { name: "Hydraulics", description: "Unsaved power-law circulation preview using selected well snapshots." },
      { name: "Product & Inventory", description: "Product catalog, section-aware stock movements and consumption analytics." },
      { name: "Mud Properties", description: "Dated fluid samples, laboratory readings and derived rheology." },
      { name: "Mud Pits", description: "Surface pit snapshots, capacity, volume and recorded density." },
      { name: "Solids Control", description: "Equipment configurations, screen designations and recorded usage hours." },
      { name: "Mud Pumps", description: "Immutable pump configurations and nominal circulation calculations." },
      { name: "Drill String", description: "Immutable configuration revisions, tubular volume calculations, TFA and current-geometry annular preview." },
      {
        name: "Wells",
        description:
          "Well selection, historical management, and lifecycle operations. Project relationships are data-integrity safeguards, not authorization. Historical water-depth units remain unresolved.",
      },
      {
        name: "Projects",
        description:
          "Project creation, discovery, partial updates, and idempotent archive/restore in controlled development environments. Organization identity and ownership are not verified.",
      },
      {
        name: "Wellbore Geometry",
        description:
          "Actual physical geometry intervals, independent of the planned geometry program. Nested tubular intervals can overlap.",
      },
      {
        name: "Wellbore Geometry Program",
        description:
          "Planned drilling and casing sections, independent of actual physical geometry.",
      },
      {
        name: "Wellbore Survey",
        description:
          "Measured directional survey inputs. Calculated trajectory results are outside these endpoints.",
      },
    ],
  },
});
