import { expect, it } from "bun:test";
import { getTableColumns } from "drizzle-orm";
import {
  wellboreGeometryIntervalCreateSchema,
  wellboreGeometryIntervalSelectSchema,
  wellboreGeometryProgramSectionCreateSchema,
  wellboreGeometryProgramSectionSelectSchema,
  wellboreSectionTypes,
  wellboreSurveyStationCreateSchema,
  wellboreSurveyStationSelectSchema,
} from "validation";
import {
  wellboreGeometryIntervals,
  wellboreGeometryProgramSections,
  wellboreSectionType,
  wellboreSurveyStations,
} from "./index";

const metadata = {
  id: "d23a0000-0000-4000-8000-000000000001",
  well_id: "d23a0000-0000-4000-8000-000000000002",
  created_at: new Date("2026-11-29T00:00:00Z"),
  updated_at: new Date("2026-11-29T00:00:00Z"),
};

it("shares persisted section type values with validation", () => {
  expect(wellboreSectionType.enumValues).toEqual([...wellboreSectionTypes]);
});

it("matches geometry insert types and serialized select fields", () => {
  const row: typeof wellboreGeometryIntervals.$inferSelect = {
    ...wellboreGeometryIntervalCreateSchema.parse({
      section_type: "casing",
      top_md_m: 0,
      bottom_md_m: 100,
      outer_diameter_inch: 9.625,
      bore_diameter_inch: 8.0625,
    }),
    ...metadata,
  };
  const insert: typeof wellboreGeometryIntervals.$inferInsert = row;
  const response = wellboreGeometryIntervalSelectSchema.parse(
    JSON.parse(JSON.stringify(insert)),
  );
  expect(Object.keys(response).sort()).toEqual(
    Object.keys(getTableColumns(wellboreGeometryIntervals)).sort(),
  );
});

it("matches planned section insert types and serialized select fields", () => {
  const row: typeof wellboreGeometryProgramSections.$inferSelect = {
    ...wellboreGeometryProgramSectionCreateSchema.parse({
      planned_hole_diameter_inch: 12.25,
      planned_section_td_m: 100,
    }),
    ...metadata,
  };
  const insert: typeof wellboreGeometryProgramSections.$inferInsert = row;
  const response = wellboreGeometryProgramSectionSelectSchema.parse(
    JSON.parse(JSON.stringify(insert)),
  );
  expect(Object.keys(response).sort()).toEqual(
    Object.keys(getTableColumns(wellboreGeometryProgramSections)).sort(),
  );
});

it("matches survey station insert types and serialized select fields", () => {
  const row: typeof wellboreSurveyStations.$inferSelect = {
    ...wellboreSurveyStationCreateSchema.parse({
      md_m: 0,
      inclination_deg: 120,
      azimuth_deg: 359.999,
    }),
    ...metadata,
  };
  const insert: typeof wellboreSurveyStations.$inferInsert = row;
  const response = wellboreSurveyStationSelectSchema.parse(
    JSON.parse(JSON.stringify(insert)),
  );
  expect(Object.keys(response).sort()).toEqual(
    Object.keys(getTableColumns(wellboreSurveyStations)).sort(),
  );
});
