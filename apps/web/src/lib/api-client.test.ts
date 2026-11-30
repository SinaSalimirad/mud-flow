import { describe, expect, it } from "bun:test";
import { treaty } from "@elysiajs/eden";
import type { App } from "api";
import { z } from "zod";
import { checkResponse, readResponse } from "./api-client";

describe("API response handling", () => {
  it("describes a failed fetch as a connection failure rather than an HTTP response", async () => {
    const api = treaty<App>("http://localhost:1", {
      fetcher: Object.assign(
        async () => {
          throw new TypeError("Failed to fetch");
        },
        { preconnect: fetch.preconnect },
      ),
    });
    const result = await api.api.v1.wells.get({
      query: { page: 1, page_size: 20 },
    });
    expect(result.response).toBeUndefined();
    expect(() => checkResponse(result)).toThrow("Could not reach the API");
  });

  it("preserves genuine HTTP errors without a domain error body", () => {
    expect(() =>
      checkResponse({
        error: { status: 503, value: "Unavailable" },
        response: new Response("Unavailable", { status: 503 }),
      }),
    ).toThrow("Request failed (HTTP 503).");
  });

  it("preserves a domain error message", () => {
    expect(() =>
      checkResponse({
        error: {
          status: 409,
          value: {
            code: "DUPLICATE_SURVEY_STATION",
            message: "Station already exists.",
          },
        },
        response: new Response(null, { status: 409 }),
      }),
    ).toThrow("Station already exists.");
  });

  it("rejects unexpected success payloads", () => {
    expect(() =>
      readResponse(
        { data: { depth: "invalid" }, error: null },
        z.object({ depth: z.number() }),
      ),
    ).toThrow("The API returned an unexpected response.");
  });

  it("returns validated success data", () => {
    expect(
      readResponse(
        { data: { depth: 1200 }, error: null },
        z.object({ depth: z.number() }),
      ),
    ).toEqual({ depth: 1200 });
  });
});
