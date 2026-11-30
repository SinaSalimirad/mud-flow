import { projectCreateSchema, wellCreateSchema } from "validation";
import { env } from "../config/env";
import { closeDb, db } from "./index";
import { seedDrillString } from "./seed-drill-string";
import { seedPumps } from "./seed-pumps";
import { seedMudPits } from "./seed-mud-pits";
import { seedDailyReports } from "./seed-daily-reports";
import { seedInventory } from "./seed-inventory";
import { seedMudProperties } from "./seed-mud-properties";
import { seedSolidsControl } from "./seed-solids-control";
import {
  projects,
  wellboreGeometryIntervals,
  wellboreGeometryProgramSections,
  wellboreSurveyStations,
  wells,
} from "./schema";
import {
  demoIntervals,
  demoManagementProjects,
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

async function seedManagement() {
  return db.transaction(async (tx) => {
    let projectCount = 0;
    let wellCount = 0;
    for (const fixture of demoManagementProjects) {
      const created = await tx
        .insert(projects)
        .values({
          ...projectCreateSchema.parse(fixture.input),
          id: fixture.id,
          status: fixture.status,
          archived_at: fixture.archivedAt ? new Date(fixture.archivedAt) : null,
        })
        .onConflictDoNothing({ target: projects.id })
        .returning({ id: projects.id });

      // A previously seeded project is never reset, restored, or repopulated.
      if (created.length === 0) continue;

      await tx.insert(wells).values(
        fixture.wells.map((well) => ({
          ...wellCreateSchema.parse(well.input),
          id: well.id,
          status: well.status,
          archived_at: well.archivedAt ? new Date(well.archivedAt) : null,
        })),
      );
      projectCount += 1;
      wellCount += fixture.wells.length;
    }
    return { projectCount, wellCount };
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
  const management = await seedManagement();
  console.log(
    `Created ${management.projectCount} management projects and ${management.wellCount} wells; existing records were preserved.`,
  );
  const drillStrings = await seedDrillString();
  console.log(`Created ${drillStrings} drill string snapshots; existing records were preserved.`);
  const pumps = await seedPumps();
  console.log(`Created ${pumps} pump snapshots; existing records were preserved.`);
  const solidsControl = await seedSolidsControl();
  console.log(`Created ${solidsControl} solids control snapshots; existing records were preserved.`);
  const mudPits = await seedMudPits();
  console.log(`Created ${mudPits} mud pit snapshots; existing records were preserved.`);
  const mudProperties = await seedMudProperties();
  console.log(`Created ${mudProperties} mud property snapshots; existing records were preserved.`);
  const inventory = await seedInventory();
  console.log(`Created ${inventory} demo inventory products; existing ledgers were preserved.`);
  const reports = await seedDailyReports();
  console.log(`Created ${reports} demo reports; existing reports were preserved.`);
  console.log(`Well ID: ${demoWellId}`);
  console.log(`Open ${env.WEB_ORIGIN} and select DEMO-01 for geometry, drill string, pumps, solids control and mud pits, or open /wells and /projects for management.`);
} catch (error) {
  console.error("Seed failed", error);
  process.exitCode = 1;
} finally {
  await closeDb();
}
