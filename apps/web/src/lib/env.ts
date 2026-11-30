import { z } from "zod";

const schema = z.object({
  VITE_API_URL: z
    .url({ protocol: /^https?$/ })
    .transform((value) => new URL(value).origin),
});

export const env = schema.safeParse(import.meta.env);
