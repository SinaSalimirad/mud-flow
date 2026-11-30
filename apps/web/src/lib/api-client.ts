import { treaty } from "@elysiajs/eden";
import type { App } from "api";
import { z } from "zod";
import { env } from "./env";

const errorSchema = z.object({ code: z.string(), message: z.string() });

export function getApi() {
  if (!env.success)
    throw new Error("Configure VITE_API_URL before connecting to MudFlow.");
  // The shared response schemas expect serialized ISO timestamp strings, not Date objects.
  return treaty<App>(env.data.VITE_API_URL, { parseDate: false });
}

export function checkResponse(result: { error: unknown; response?: Response }) {
  if (!result.error) return;
  if (!result.response) {
    throw new Error(
      "Could not reach the API. Check your connection and try again.",
    );
  }
  const error = z
    .object({ status: z.number(), value: z.unknown() })
    .safeParse(result.error);
  if (error.success) {
    const domainError = errorSchema.safeParse(error.data.value);
    if (domainError.success) throw new Error(domainError.data.message);
    throw new Error(`Request failed (HTTP ${error.data.status}).`);
  }
  throw new Error(
    "Could not reach the API. Check your connection and try again.",
  );
}

export function readResponse<T>(
  result: { data: unknown; error: unknown; response?: Response },
  schema: z.ZodType<T>,
) {
  checkResponse(result);
  const parsed = schema.safeParse(result.data);
  if (!parsed.success)
    throw new Error("The API returned an unexpected response.");
  return parsed.data;
}
