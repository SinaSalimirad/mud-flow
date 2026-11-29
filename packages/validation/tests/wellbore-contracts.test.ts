import { describe, expect, it } from "bun:test";
import {
  wellboreGeometryIntervalCreateSchema,
  wellboreGeometryIntervalDataSchema,
  wellboreGeometryIntervalListSchema,
  wellboreGeometryIntervalParamsSchema,
  wellboreGeometryIntervalSelectSchema,
  wellboreGeometryIntervalUpdateSchema,
  wellboreGeometryProgramSectionCreateSchema,
  wellboreGeometryProgramSectionDataSchema,
  wellboreGeometryProgramSectionListSchema,
  wellboreGeometryProgramSectionParamsSchema,
  wellboreGeometryProgramSectionSelectSchema,
  wellboreGeometryProgramSectionUpdateSchema,
  wellboreSurveyStationCreateSchema,
  wellboreSurveyStationDataSchema,
  wellboreSurveyStationListSchema,
  wellboreSurveyStationParamsSchema,
  wellboreSurveyStationSelectSchema,
  wellboreSurveyStationUpdateSchema,
  wellboreWellParamsSchema,
} from "../src";

const records = [
  {
    name: "geometry interval",
    create: wellboreGeometryIntervalCreateSchema,
    update: wellboreGeometryIntervalUpdateSchema,
    complete: wellboreGeometryIntervalDataSchema,
    select: wellboreGeometryIntervalSelectSchema,
    list: wellboreGeometryIntervalListSchema,
    params: wellboreGeometryIntervalParamsSchema,
    data: {
      section_type: "casing",
      top_md_m: 0,
      bottom_md_m: 100,
      outer_diameter_inch: 9.625,
      bore_diameter_inch: 8.0625,
      linear_weight_lb_ft: null,
      grade: null,
    },
    patch: { bottom_md_m: 200 },
    required: "bottom_md_m",
    nullable: "grade",
  },
  {
    name: "program section",
    create: wellboreGeometryProgramSectionCreateSchema,
    update: wellboreGeometryProgramSectionUpdateSchema,
    complete: wellboreGeometryProgramSectionDataSchema,
    select: wellboreGeometryProgramSectionSelectSchema,
    list: wellboreGeometryProgramSectionListSchema,
    params: wellboreGeometryProgramSectionParamsSchema,
    data: {
      planned_hole_diameter_inch: 12.25,
      planned_casing_od_inch: null,
      planned_section_td_m: 100,
    },
    patch: { planned_section_td_m: 200 },
    required: "planned_section_td_m",
    nullable: "planned_casing_od_inch",
  },
  {
    name: "survey station",
    create: wellboreSurveyStationCreateSchema,
    update: wellboreSurveyStationUpdateSchema,
    complete: wellboreSurveyStationDataSchema,
    select: wellboreSurveyStationSelectSchema,
    list: wellboreSurveyStationListSchema,
    params: wellboreSurveyStationParamsSchema,
    data: { md_m: 100, inclination_deg: 120, azimuth_deg: 359.999 },
    patch: { md_m: 200 },
    required: "md_m",
    nullable: null,
  },
] as const;

const ids = {
  well_id: "d23a0000-0000-4000-8000-000000000001",
  id: "d23a0000-0000-4000-8000-000000000002",
};
const timestamps = {
  created_at: "2026-11-29T00:00:00.000Z",
  updated_at: "2026-11-29T00:00:00.000Z",
};

for (const record of records) {
  describe(`${record.name} contracts`, () => {
    it("rejects unknown, immutable, and derived mutation fields", () => {
      for (const field of [
        "id",
        "well_id",
        "created_at",
        "updated_at",
        "unknown",
        "tvd_m",
        "dls",
        "northing",
        "easting",
      ]) {
        expect(
          record.create.safeParse({ ...record.data, [field]: 1 }).success,
        ).toBe(false);
        expect(
          record.update.safeParse({ ...record.patch, [field]: 1 }).success,
        ).toBe(false);
      }
    });

    it("rejects empty PATCH requests and preserves omissions without defaults", () => {
      expect(record.update.safeParse({}).success).toBe(false);
      expect(
        record.update.safeParse({ [record.required]: undefined }).success,
      ).toBe(false);
      expect(record.update.parse(record.patch)).toEqual(record.patch);
      expect(record.complete.safeParse(record.patch).success).toBe(false);
      expect(record.update.safeParse({ [record.required]: null }).success).toBe(
        false,
      );
    });

    it("accepts explicit null only for nullable PATCH fields", () => {
      if (record.nullable !== null) {
        const patch = { [record.nullable]: null };
        expect(record.update.parse(patch)).toEqual(patch);
      } else {
        for (const field of Object.keys(record.data)) {
          expect(record.update.safeParse({ [field]: null }).success).toBe(
            false,
          );
        }
      }
    });

    it("rejects invalid numeric input in both create and PATCH contracts", () => {
      for (const value of [
        NaN,
        Infinity,
        -Infinity,
        "1",
        "",
        true,
        -1,
        1000000,
        0.00001,
      ]) {
        expect(
          record.create.safeParse({ ...record.data, [record.required]: value })
            .success,
        ).toBe(false);
        expect(
          record.update.safeParse({ [record.required]: value }).success,
        ).toBe(false);
      }
    });

    it("validates both resource identifiers and well-only identifiers", () => {
      expect(record.params.parse(ids)).toEqual(ids);
      expect(record.params.safeParse({ ...ids, id: "bad" }).success).toBe(
        false,
      );
      expect(record.params.safeParse({ ...ids, well_id: "bad" }).success).toBe(
        false,
      );
      expect(record.params.safeParse({ id: ids.id }).success).toBe(false);
      expect(wellboreWellParamsSchema.parse({ well_id: ids.well_id })).toEqual({
        well_id: ids.well_id,
      });
    });

    it("requires persisted fields and serialized timestamps in select/list contracts", () => {
      const row = { ...record.data, ...ids, ...timestamps };
      expect(record.select.parse(row)).toEqual(row);
      const rows: unknown[] = record.list.parse([row, row]);
      expect(rows).toEqual([row, row]);
      expect(record.list.parse([])).toEqual([]);
      expect(record.list.safeParse([row, record.data]).success).toBe(false);
      expect(record.select.safeParse({ ...row, id: undefined }).success).toBe(
        false,
      );
      expect(
        record.select.safeParse({ ...row, created_at: new Date() }).success,
      ).toBe(false);
      expect(
        record.select.safeParse({ ...row, updated_at: "yesterday" }).success,
      ).toBe(false);
      if (record.nullable !== null) {
        expect(
          record.select.safeParse({ ...row, [record.nullable]: undefined })
            .success,
        ).toBe(false);
      }
    });
  });
}

it("preserves database-valid blank grades in responses while rejecting them in mutations", () => {
  const row = { ...records[0].data, ...ids, ...timestamps, grade: "" };
  expect(wellboreGeometryIntervalSelectSchema.parse(row).grade).toBe("");
  expect(
    wellboreGeometryIntervalCreateSchema.safeParse({
      ...records[0].data,
      grade: "",
    }).success,
  ).toBe(false);
});
