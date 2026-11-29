import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import {
  initializeTestDatabase,
  openGuardedTestPool,
  testDatabaseConfig,
} from "../src/modules/wellbore/tests/test-database";

const root = resolve(import.meta.dir, "../../..");
const mode = process.argv[2] ?? "all";
const modes = ["unit", "integration", "e2e", "concurrency", "all", "init"];
if (!modes.includes(mode)) throw new Error(`Unknown test mode: ${mode}`);

async function run(
  files: string[],
  environment: Record<string, string | undefined>,
) {
  if (!files.length) throw new Error("No matching test files found.");
  const child = Bun.spawn(
    [process.execPath, "test", "--timeout", "15000", ...files],
    {
      cwd: root,
      env: environment,
      stdout: "inherit",
      stderr: "inherit",
    },
  );
  const timeout = setTimeout(() => child.kill(), 120000);
  try {
    const code = await child.exited;
    if (code !== 0) throw new Error(`Test process failed (${code}).`);
  } finally {
    clearTimeout(timeout);
  }
}

if (mode === "init") {
  await initializeTestDatabase();
  console.log(
    "Dedicated test database marker verified; no database was reset.",
  );
} else {
  const files: string[] = [];
  for (const directory of ["apps/api/src", "packages/validation/tests"]) {
    for await (const path of new Bun.Glob("**/*.test.ts").scan({
      cwd: resolve(root, directory),
    }))
      files.push(`./${directory}/${path}`);
  }
  files.sort();
  const unit = files.filter(
    (file) =>
      !file.endsWith(".integration.test.ts") && !file.endsWith(".e2e.test.ts"),
  );
  const integration = files.filter((file) =>
    file.endsWith(".integration.test.ts"),
  );
  const e2e = files.filter((file) => file.endsWith(".e2e.test.ts"));
  let environment = { ...process.env };
  if (mode !== "unit") {
    const config = testDatabaseConfig();
    const pool = await openGuardedTestPool();
    try {
      await migrate(drizzle(pool, { casing: "snake_case" }), {
        migrationsFolder: resolve(root, "apps/api/src/db/migrations"),
      });
    } finally {
      await pool.end();
    }
    environment = {
      ...environment,
      NODE_ENV: "development",
      DATABASE_URL: config.url,
      PGOPTIONS:
        "-c statement_timeout=5000 -c lock_timeout=3000 -c idle_in_transaction_session_timeout=5000 -c search_path=public",
    };
  }
  if (mode === "unit" || mode === "all")
    await run(unit, {
      ...environment,
      NODE_ENV: "development",
      DATABASE_URL:
        "postgres://unused:unused@127.0.0.1:1/mud_flow_controller_test",
    });
  if (mode === "integration" || mode === "all")
    await run(integration, environment);
  // Separate processes prevent service spies and module-cached app pools from leaking across E2E suites.
  const isolated =
    mode === "concurrency"
      ? [...integration, ...e2e].filter((file) =>
          /concurrency|locking|transaction/.test(file),
        )
      : e2e;
  if (["e2e", "concurrency", "all"].includes(mode))
    for (const file of isolated) await run([file], environment);
}
