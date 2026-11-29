// example

// import * as z from "zod";

// export const projectStatusSchema = z.enum(["Active", "Planned", "Completed"]);
// export type ProjectStatus = z.infer<typeof projectStatusSchema>;

// export const projectCurrencySchema = z.enum(["USD", "EUR", "IRR"]);
// export type ProjectCurrency = z.infer<typeof projectCurrencySchema>;

// // What the client sends to create a project. `well`, `active_well`, `last_report`
// // and `status` are not here: a new project has no wells yet, so the server sets
// // them (0, null, null, "Planned") instead of trusting the client with them.
// export const projectCreateSchema = z.object({
//   project_name: z.string().trim().min(1).max(120),
//   operator: z.string().trim().min(1).max(120),
//   contractor: z.string().trim().min(1).max(120),
//   field: z.string().trim().min(1).max(120),
//   country: z.string().trim().min(1).max(120),
//   currency: projectCurrencySchema,
// });
// export type ProjectCreate = z.infer<typeof projectCreateSchema>;
