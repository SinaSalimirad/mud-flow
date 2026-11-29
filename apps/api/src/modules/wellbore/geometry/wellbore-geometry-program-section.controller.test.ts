import {
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  mock,
  spyOn,
} from "bun:test";
import {
  wellboreGeometryProgramSectionCreateSchema,
  wellboreGeometryProgramSectionListSchema,
  wellboreGeometryProgramSectionSelectSchema,
} from "validation";
import { DomainError } from "../../../lib/errors/domain-error";
import {
  jsonRequest,
  openControllerTestApp,
  recordId,
  recordMetadata,
  wellId,
} from "../tests/controller-test-helpers";

const input = wellboreGeometryProgramSectionCreateSchema.parse({
  planned_hole_diameter_inch: 12.25,
  planned_casing_od_inch: 9.625,
  planned_section_td_m: 2300,
});
const row = { ...input, ...recordMetadata };
const path = `/api/v1/wells/${wellId}/geometry/program-sections`;

describe("wellbore-geometry-program-section controllers", () => {
  let context: Awaited<ReturnType<typeof openControllerTestApp>>;
  beforeAll(async () => {
    context = await openControllerTestApp();
  });
  afterEach(() => {
    mock.restore();
  });

  it("returns an ordered collection or an empty array with HTTP 200", async () => {
    const call = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "findMany",
    ).mockResolvedValue([row]);
    const response = await context.app.handle(
      new Request(`http://localhost${path}`),
    );
    expect(response.status).toBe(200);
    const payload = wellboreGeometryProgramSectionListSchema.parse(
      await response.json(),
    );
    expect(payload).toEqual([
      {
        ...row,
        created_at: row.created_at.toISOString(),
        updated_at: row.updated_at.toISOString(),
      },
    ]);
    expect(call).toHaveBeenCalledWith(wellId);
    call.mockResolvedValue([]);
    const empty = await context.app.handle(
      new Request(`http://localhost${path}`),
    );
    expect(empty.status).toBe(200);
    expect(await empty.json()).toEqual([]);
  });

  it("reads one record using both URL identifiers and serializes dates", async () => {
    const call = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "findById",
    ).mockResolvedValue(row);
    const response = await context.app.handle(
      new Request(`http://localhost${path}/${recordId}`),
    );
    expect(response.status).toBe(200);
    expect(
      wellboreGeometryProgramSectionSelectSchema.parse(await response.json())
        .id,
    ).toBe(recordId);
    expect(call).toHaveBeenCalledWith(wellId, recordId);
  });

  it("creates with HTTP 201 and passes the authoritative validated body", async () => {
    const call = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "create",
    ).mockResolvedValue(row);
    const response = await context.app.handle(jsonRequest(path, "POST", input));
    expect(response.status).toBe(201);
    expect(
      wellboreGeometryProgramSectionSelectSchema.parse(await response.json())
        .well_id,
    ).toBe(wellId);
    expect(call).toHaveBeenCalledWith(wellId, input);
  });

  it("passes a partial PATCH without adding omitted fields", async () => {
    const call = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "update",
    ).mockResolvedValue({ ...row, ...{ planned_section_td_m: 2400 } });
    const response = await context.app.handle(
      jsonRequest(`${path}/${recordId}`, "PATCH", {
        planned_section_td_m: 2400,
      }),
    );
    expect(response.status).toBe(200);
    expect(
      wellboreGeometryProgramSectionSelectSchema.safeParse(
        await response.json(),
      ).success,
    ).toBe(true);
    expect(call).toHaveBeenCalledWith(wellId, recordId, {
      planned_section_td_m: 2400,
    });
  });

  it("deletes with HTTP 204 and an empty response body", async () => {
    const call = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "remove",
    ).mockResolvedValue(row);
    const response = await context.app.handle(
      new Request(`http://localhost${path}/${recordId}`, { method: "DELETE" }),
    );
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(response.headers.get("content-type")).toBeNull();
    expect(call).toHaveBeenCalledWith(wellId, recordId);
  });

  it("rejects invalid UUIDs before invoking services", async () => {
    const list = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "findMany",
    );
    const read = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "findById",
    );
    const invalidWell = path.replace(wellId, "bad");
    expect(
      (await context.app.handle(new Request(`http://localhost${invalidWell}`)))
        .status,
    ).toBe(422);
    expect(
      (await context.app.handle(new Request(`http://localhost${path}/bad`)))
        .status,
    ).toBe(422);
    expect(list).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });

  it("rejects invalid, unknown, and immutable mutation fields before invoking services", async () => {
    const create = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "create",
    );
    const update = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "update",
    );
    expect(
      (
        await context.app.handle(
          jsonRequest(path, "POST", {
            ...input,
            ...{ planned_section_td_m: 0 },
          }),
        )
      ).status,
    ).toBe(422);
    expect(
      (
        await context.app.handle(
          jsonRequest(`${path}/${recordId}`, "PATCH", {}),
        )
      ).status,
    ).toBe(422);
    for (const field of [
      "id",
      "well_id",
      "created_at",
      "updated_at",
      "unknown",
      "tvd_m",
    ]) {
      expect(
        (
          await context.app.handle(
            jsonRequest(path, "POST", { ...input, [field]: "unexpected" }),
          )
        ).status,
      ).toBe(422);
      expect(
        (
          await context.app.handle(
            jsonRequest(`${path}/${recordId}`, "PATCH", {
              ...{ planned_section_td_m: 2400 },
              [field]: "unexpected",
            }),
          )
        ).status,
      ).toBe(422);
    }
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("maps missing resources to HTTP 404 without leaking error causes", async () => {
    spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "findById",
    ).mockRejectedValue(
      new DomainError(
        "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
        "Resource not found in this well.",
        { cause: new Error("private SQL") },
      ),
    );
    const response = await context.app.handle(
      new Request(`http://localhost${path}/${recordId}`),
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      code: "GEOMETRY_PROGRAM_SECTION_NOT_FOUND",
      message: "Resource not found in this well.",
    });
  });

  it("preserves explicit null in a nullable PATCH field", async () => {
    const call = spyOn(
      context.services.wellboreGeometryProgramSectionsServices,
      "update",
    ).mockResolvedValue({ ...row, ...{ planned_casing_od_inch: null } });
    const response = await context.app.handle(
      jsonRequest(`${path}/${recordId}`, "PATCH", {
        planned_casing_od_inch: null,
      }),
    );
    expect(response.status).toBe(200);
    expect(call).toHaveBeenCalledWith(wellId, recordId, {
      planned_casing_od_inch: null,
    });
  });
});
