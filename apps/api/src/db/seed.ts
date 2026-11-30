import { wellCreateSchema } from "validation";
import { env } from "../config/env";
import { closeDb, db } from "./index";
import {
  projects,
  wellboreGeometryIntervals,
  wellboreGeometryProgramSections,
  wellboreSurveyStations,
  wells,
} from "./schema";
import {
  demoIntervals,
  demoOrganizationId,
  demoProgram,
  demoProjectId,
  demoSpudDate,
  demoSurvey,
  demoWellId,
} from "./seed-data";

async function seedWellbore() {
  return db.transaction(async (tx) => {
    // The project is the seed marker; concurrent or repeated runs preserve demo edits.
    const created = await tx
      .insert(projects)
      .values({
        id: demoProjectId,
        organizationId: demoOrganizationId,
        name: "Wellbore Demo Project",
        description: "Dummy data for exploring the wellbore workspace.",
        status: "active",
        field: "Demo Field",
        currency: "USD",
      })
      .onConflictDoNothing({ target: projects.id })
      .returning({ id: projects.id });
    if (created.length === 0) return false;

    const spudDate = wellCreateSchema.shape.spud_date.safeParse(
      process.env.DEMO_SPUD_DATE ?? demoSpudDate,
    );
    if (!spudDate.success)
      throw new Error(
        "DEMO_SPUD_DATE must be a valid YYYY-MM-DD date when provided.",
      );
    await tx.insert(wells).values({
      id: demoWellId,
      project_id: demoProjectId,
      name: "DEMO-01",
      designation: "development",
      well_type: "directional",
      status: "ongoing",
      rig_name: "Demo Rig 01",
      rig_type: "onshore",
      spud_date: spudDate.data,
    });
    await tx
      .insert(wellboreGeometryIntervals)
      .values(
        demoIntervals.map((interval) => ({ ...interval, well_id: demoWellId })),
      );
    await tx
      .insert(wellboreGeometryProgramSections)
      .values(
        demoProgram.map((section) => ({ ...section, well_id: demoWellId })),
      );
    await tx
      .insert(wellboreSurveyStations)
      .values(
        demoSurvey.map((station) => ({ ...station, well_id: demoWellId })),
      );
    return true;
  });
}

try {
  if (env.NODE_ENV !== "development") {
    throw new Error("Dummy data can only be seeded in development.");
  }
  const created = await seedWellbore();
  console.log(
    created
      ? "Created DEMO-01: 6 intervals, 6 planned sections, 16 survey stations."
      : "Demo project already exists; existing data was preserved.",
  );
  console.log(`Well ID: ${demoWellId}`);
  console.log(`Open ${env.WEB_ORIGIN} and select DEMO-01.`);
} catch (error) {
  console.error("Seed failed", error);
  process.exitCode = 1;
} finally {
  await closeDb();
}
