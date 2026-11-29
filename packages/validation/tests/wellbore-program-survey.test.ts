import { describe, expect, it } from "bun:test";
import {
  wellboreGeometryProgramSectionCreateSchema as programCreate,
  wellboreGeometryProgramSectionDataSchema as programData,
  wellboreGeometryProgramSectionUpdateSchema as programUpdate,
  wellboreSurveyStationCreateSchema as surveyCreate,
} from "../src";

describe("planned geometry sections", () => {
  const section = {
    planned_hole_diameter_inch: 12.25,
    planned_casing_od_inch: 9.625,
    planned_section_td_m: 2500.25,
  };

  it("accepts fractional dimensions and optional or null casing", () => {
    expect(programCreate.parse(section)).toEqual(section);
    expect(
      programCreate.parse({ ...section, planned_casing_od_inch: undefined })
        .planned_casing_od_inch,
    ).toBeNull();
    expect(
      programCreate.safeParse({ ...section, planned_casing_od_inch: null })
        .success,
    ).toBe(true);
  });

  it("rejects casing that cannot fit inside the planned hole", () => {
    for (const planned_casing_od_inch of [0, -1, 12.25, 13]) {
      expect(
        programCreate.safeParse({ ...section, planned_casing_od_inch }).success,
      ).toBe(false);
    }
    expect(
      programCreate.safeParse({ ...section, planned_hole_diameter_inch: 0 })
        .success,
    ).toBe(false);
  });

  it("requires positive termination depth", () => {
    for (const planned_section_td_m of [0, -1, null, undefined]) {
      expect(
        programCreate.safeParse({ ...section, planned_section_td_m }).success,
      ).toBe(false);
    }
  });

  it("checks casing fit after merging a partial hole-diameter change", () => {
    const patch = programUpdate.parse({ planned_hole_diameter_inch: 8.5 });
    expect(programData.safeParse({ ...section, ...patch }).success).toBe(false);
    expect(
      programData.safeParse({
        ...section,
        ...patch,
        planned_casing_od_inch: null,
      }).success,
    ).toBe(true);
  });
});

describe("directional survey stations", () => {
  const station = { md_m: 0, inclination_deg: 0, azimuth_deg: 0 };

  for (const inclination_deg of [0, 90, 120, 180]) {
    it(`accepts ${inclination_deg} degree inclination at zero measured depth`, () => {
      expect(
        surveyCreate.safeParse({ ...station, inclination_deg }).success,
      ).toBe(true);
    });
  }

  it("accepts canonical azimuth endpoints and a nonzero first measured depth", () => {
    for (const azimuth_deg of [0, 359.999]) {
      expect(
        surveyCreate.safeParse({ ...station, md_m: 100.25, azimuth_deg })
          .success,
      ).toBe(true);
    }
  });

  it("rejects noncanonical angles and excessive precision without normalization", () => {
    for (const patch of [
      { inclination_deg: -0.001 },
      { inclination_deg: 180.001 },
      { azimuth_deg: -0.001 },
      { azimuth_deg: 360 },
      { inclination_deg: 12.3456 },
      { azimuth_deg: 12.3456 },
      { md_m: -1 },
    ])
      expect(surveyCreate.safeParse({ ...station, ...patch }).success).toBe(
        false,
      );
  });
});
