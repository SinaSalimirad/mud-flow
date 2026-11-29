import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { sql } from "drizzle-orm";
import {
  wellboreGeometryIntervals,
  wellboreGeometryProgramSections,
  wellboreSurveyStations,
} from "../../../db/schema";
import {
  expectPostgresError,
  openTestDatabase,
  type QueryTestContext,
  withTestWells,
} from "./query-test-helpers";

describe("PostgreSQL engineering constraints without request validation", () => {
  let context: QueryTestContext;
  beforeAll(async () => {
    context = await openTestDatabase();
  });
  afterAll(async () => {
    await context?.close();
  });

  it("enforces foreign keys and not-null columns for all three resources", async () => {
    await withTestWells(context.database, async (tx, { wellA }) => {
      const geometry = {
        well_id: wellA,
        section_type: "open-hole" as const,
        top_md_m: 0,
        bottom_md_m: 100,
        bore_diameter_inch: 8.5,
      };
      const program = {
        well_id: wellA,
        planned_hole_diameter_inch: 12.25,
        planned_section_td_m: 100,
      };
      const survey = {
        well_id: wellA,
        md_m: 0,
        inclination_deg: 0,
        azimuth_deg: 0,
      };
      const missing = crypto.randomUUID();
      for (const operation of [
        () =>
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreGeometryIntervals)
              .values({ ...geometry, well_id: missing });
          }),
        () =>
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreGeometryProgramSections)
              .values({ ...program, well_id: missing });
          }),
        () =>
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreSurveyStations)
              .values({ ...survey, well_id: missing });
          }),
      ])
        await expectPostgresError(operation(), "23503");
      for (const operation of [
        () =>
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreGeometryIntervals)
              .values({ ...geometry, bottom_md_m: sql`NULL` });
          }),
        () =>
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreGeometryProgramSections)
              .values({ ...program, planned_hole_diameter_inch: sql`NULL` });
          }),
        () =>
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreSurveyStations)
              .values({ ...survey, inclination_deg: sql`NULL` });
          }),
      ])
        await expectPostgresError(operation(), "23502");
    });
  });

  it("rejects actual-geometry NaN values and conditional tubular-field violations", async () => {
    await withTestWells(context.database, async (tx, { wellA }) => {
      const tubular = {
        well_id: wellA,
        section_type: "casing" as const,
        top_md_m: 0,
        bottom_md_m: 100,
        outer_diameter_inch: 9.625,
        bore_diameter_inch: 8.625,
        linear_weight_lb_ft: 47,
      };
      for (const patch of [
        { top_md_m: NaN },
        { bottom_md_m: NaN },
        { outer_diameter_inch: NaN },
        { bore_diameter_inch: NaN },
        { linear_weight_lb_ft: NaN },
        { top_md_m: -1 },
        { bottom_md_m: 0 },
        { bore_diameter_inch: 0 },
        { outer_diameter_inch: 8.625 },
        { outer_diameter_inch: 8 },
        { outer_diameter_inch: null },
        { linear_weight_lb_ft: 0 },
        { section_type: "open-hole" as const },
      ])
        await expectPostgresError(
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreGeometryIntervals)
              .values({ ...tubular, ...patch });
          }),
          "23514",
        );
      const openHole = {
        ...tubular,
        section_type: "open-hole" as const,
        outer_diameter_inch: null,
        linear_weight_lb_ft: null,
      };
      for (const patch of [
        { grade: "P110" },
        { linear_weight_lb_ft: 47 },
        { outer_diameter_inch: 9.625 },
      ]) {
        await expectPostgresError(
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreGeometryIntervals)
              .values({ ...openHole, ...patch });
          }),
          "23514",
        );
      }
    });
  });

  it("enforces planned casing fit, positive depths, NaN rejection, and per-well uniqueness", async () => {
    await withTestWells(context.database, async (tx, { wellA, wellB }) => {
      const section = {
        well_id: wellA,
        planned_hole_diameter_inch: 12.25,
        planned_casing_od_inch: 9.625,
        planned_section_td_m: 100,
      };
      for (const patch of [
        { planned_hole_diameter_inch: NaN },
        { planned_casing_od_inch: NaN },
        { planned_section_td_m: NaN },
        { planned_hole_diameter_inch: 0 },
        { planned_casing_od_inch: 12.25 },
        { planned_casing_od_inch: 13 },
        { planned_casing_od_inch: 0 },
        { planned_section_td_m: 0 },
      ])
        await expectPostgresError(
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreGeometryProgramSections)
              .values({ ...section, ...patch });
          }),
          "23514",
        );
      await tx.insert(wellboreGeometryProgramSections).values(section);
      await tx
        .insert(wellboreGeometryProgramSections)
        .values({ ...section, well_id: wellB });
      await expectPostgresError(
        tx.transaction(async (nested) => {
          await nested.insert(wellboreGeometryProgramSections).values(section);
        }),
        "23505",
      );
    });
  });

  it("enforces survey angle ranges, NaN rejection, and per-well depth uniqueness", async () => {
    await withTestWells(context.database, async (tx, { wellA, wellB }) => {
      const station = {
        well_id: wellA,
        md_m: 0,
        inclination_deg: 120,
        azimuth_deg: 359.999,
      };
      for (const patch of [
        { md_m: NaN },
        { inclination_deg: NaN },
        { azimuth_deg: NaN },
        { md_m: -1 },
        { inclination_deg: -0.001 },
        { inclination_deg: 180.001 },
        { azimuth_deg: -0.001 },
        { azimuth_deg: 360 },
      ])
        await expectPostgresError(
          tx.transaction(async (nested) => {
            await nested
              .insert(wellboreSurveyStations)
              .values({ ...station, ...patch });
          }),
          "23514",
        );
      await tx.insert(wellboreSurveyStations).values(station);
      await tx
        .insert(wellboreSurveyStations)
        .values({ ...station, well_id: wellB });
      await expectPostgresError(
        tx.transaction(async (nested) => {
          await nested.insert(wellboreSurveyStations).values(station);
        }),
        "23505",
      );
    });
  });

  it("rejects numeric storage overflow but rounds excess scale according to PostgreSQL semantics", async () => {
    await withTestWells(context.database, async (tx, { wellA }) => {
      await expectPostgresError(
        tx.transaction(async (nested) => {
          await nested.insert(wellboreGeometryProgramSections).values({
            well_id: wellA,
            planned_hole_diameter_inch: 10000,
            planned_section_td_m: 100,
          });
        }),
        "22003",
      );
      const [row] = await tx
        .insert(wellboreGeometryIntervals)
        .values({
          well_id: wellA,
          section_type: "casing",
          top_md_m: 0.004,
          bottom_md_m: 100.006,
          outer_diameter_inch: 9.62506,
          bore_diameter_inch: 8.06256,
          linear_weight_lb_ft: 47.006,
        })
        .returning();
      expect(row).toMatchObject({
        top_md_m: 0,
        bottom_md_m: 100.01,
        outer_diameter_inch: 9.6251,
        bore_diameter_inch: 8.0626,
        linear_weight_lb_ft: 47.01,
      });
    });
  });
});
