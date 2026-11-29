import { describe, expect, it } from "bun:test";
import {
  wellboreGeometryIntervalDataSchema as complete,
  wellboreGeometryIntervalCreateSchema as create,
  wellboreGeometryIntervalUpdateSchema as update,
} from "../src";

const tubular = {
  section_type: "liner",
  top_md_m: 0,
  bottom_md_m: 1200,
  outer_diameter_inch: 9.625,
  bore_diameter_inch: 8.0625,
} as const;
const openHole = {
  section_type: "open-hole",
  top_md_m: 100,
  bottom_md_m: 1500,
  bore_diameter_inch: 8.5,
} as const;

describe("actual geometry intervals", () => {
  for (const section_type of ["conductor", "casing", "liner"] as const) {
    it(`accepts ${section_type} with zero top depth and omitted optional properties`, () => {
      expect(create.parse({ ...tubular, section_type })).toEqual({
        ...tubular,
        section_type,
        linear_weight_lb_ft: null,
        grade: null,
      });
    });
  }

  it("accepts open hole with absent or null tubular fields", () => {
    expect(create.parse(openHole)).toEqual({
      ...openHole,
      outer_diameter_inch: null,
      linear_weight_lb_ft: null,
      grade: null,
    });
    expect(
      create.safeParse({
        ...openHole,
        outer_diameter_inch: null,
        linear_weight_lb_ft: null,
        grade: null,
      }).success,
    ).toBe(true);
  });

  it("rejects equal, reversed, negative, or missing depths", () => {
    for (const patch of [
      { bottom_md_m: 0 },
      { bottom_md_m: -1 },
      { top_md_m: -1 },
      { top_md_m: 1300 },
      { bottom_md_m: undefined },
    ])
      expect(create.safeParse({ ...tubular, ...patch }).success).toBe(false);
  });

  it("requires a tubular outside diameter greater than the bore diameter", () => {
    for (const outer_diameter_inch of [undefined, null, 0, -1, 8, 8.0625]) {
      expect(
        create.safeParse({ ...tubular, outer_diameter_inch }).success,
      ).toBe(false);
    }
    for (const bore_diameter_inch of [undefined, null, 0, -1]) {
      expect(create.safeParse({ ...tubular, bore_diameter_inch }).success).toBe(
        false,
      );
    }
  });

  it("rejects each non-null tubular property for open hole at its field path", () => {
    for (const [field, value] of [
      ["outer_diameter_inch", 9.625],
      ["linear_weight_lb_ft", 40],
      ["grade", "P110"],
    ] as const) {
      const result = create.safeParse({ ...openHole, [field]: value });
      expect(result.success).toBe(false);
      if (!result.success)
        expect(
          result.error.issues.some((issue) => issue.path[0] === field),
        ).toBe(true);
    }
  });

  it("accepts standard and proprietary grades but rejects blanks and oversized grades", () => {
    for (const grade of ["P110", "Proprietary grade", "X".repeat(50), null]) {
      expect(create.safeParse({ ...tubular, grade }).success).toBe(true);
    }
    for (const grade of ["", " \t\n", "X".repeat(51)]) {
      expect(create.safeParse({ ...tubular, grade }).success).toBe(false);
    }
    for (const linear_weight_lb_ft of [0, -1]) {
      expect(
        create.safeParse({ ...tubular, linear_weight_lb_ft }).success,
      ).toBe(false);
    }
  });

  it("validates a merged PATCH state without silently deleting tubular properties", () => {
    const existing = create.parse({
      ...tubular,
      linear_weight_lb_ft: 40,
      grade: "P110",
    });
    const patch = update.parse({ section_type: "open-hole" });
    expect(complete.safeParse({ ...existing, ...patch }).success).toBe(false);
    const cleared = update.parse({
      section_type: "open-hole",
      outer_diameter_inch: null,
      linear_weight_lb_ft: null,
      grade: null,
    });
    expect(complete.safeParse({ ...existing, ...cleared }).success).toBe(true);
    expect(
      complete.safeParse({ ...existing, ...update.parse({ bottom_md_m: 0 }) })
        .success,
    ).toBe(false);
    expect(
      complete.safeParse({
        ...existing,
        ...update.parse({ bore_diameter_inch: 10 }),
      }).success,
    ).toBe(false);
  });

  it("rejects changing open hole to casing until the merged state has an outside diameter", () => {
    const existing = create.parse(openHole);
    expect(
      complete.safeParse({
        ...existing,
        ...update.parse({ section_type: "casing" }),
      }).success,
    ).toBe(false);
  });
});
