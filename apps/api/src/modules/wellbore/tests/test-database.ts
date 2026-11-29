import { Pool } from "pg";

export function testDatabaseConfig(
  source: Record<string, string | undefined> = process.env,
) {
  if (source.NODE_ENV === "production")
    throw new Error("Database tests refuse NODE_ENV=production.");
  if (
    !source.TEST_DATABASE_URL ||
    !source.TEST_DATABASE_TOKEN ||
    source.TEST_DATABASE_TOKEN.length < 32
  ) {
    throw new Error(
      "Database tests require TEST_DATABASE_URL and a TEST_DATABASE_TOKEN of at least 32 characters. There is no DATABASE_URL fallback.",
    );
  }
  const url = new URL(source.TEST_DATABASE_URL);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.pathname.endsWith("_test") ||
    !url.username ||
    url.search
  ) {
    throw new Error(
      "Select an explicit PostgreSQL test database ending in _test, with a dedicated role and no URL query options.",
    );
  }
  return {
    url: source.TEST_DATABASE_URL,
    token: source.TEST_DATABASE_TOKEN,
    database: decodeURIComponent(url.pathname.slice(1)),
    role: decodeURIComponent(url.username),
  };
}

type TestConfig = ReturnType<typeof testDatabaseConfig>;

function createPool(config: TestConfig) {
  return new Pool({
    connectionString: config.url,
    max: 4,
    connectionTimeoutMillis: 5000,
    statement_timeout: 5000,
    lock_timeout: 3000,
    query_timeout: 7000,
    options:
      "-c idle_in_transaction_session_timeout=5000 -c search_path=public",
  });
}

async function verifyIdentity(pool: Pool, config: TestConfig) {
  const result = await pool.query<{
    database: string;
    role: string;
    owner: string;
    superuser: boolean;
    createdb: boolean;
    createrole: boolean;
  }>(`SELECT current_database() AS database, current_user AS role,
    pg_get_userbyid(d.datdba) AS owner, r.rolsuper AS superuser,
    r.rolcreatedb AS createdb, r.rolcreaterole AS createrole
    FROM pg_database d JOIN pg_roles r ON r.rolname = current_user
    WHERE d.datname = current_database()`);
  const identity = result.rows[0];
  if (
    !identity ||
    identity.database !== config.database ||
    identity.role !== config.role ||
    identity.owner !== config.role ||
    identity.superuser ||
    identity.createdb ||
    identity.createrole
  ) {
    throw new Error(
      "Test database identity check failed. Use a dedicated database owned by a non-superuser role without CREATEDB or CREATEROLE.",
    );
  }
}

async function verifyMarker(pool: Pool, config: TestConfig) {
  const result = await pool.query<{
    token: string;
    database_name: string;
    role_name: string;
  }>(
    "SELECT token, database_name, role_name FROM mudflow_test.environment WHERE purpose = $1",
    ["wellbore-tests"],
  );
  const marker = result.rows[0];
  if (
    !marker ||
    marker.token !== config.token ||
    marker.database_name !== config.database ||
    marker.role_name !== config.role
  ) {
    throw new Error(
      "Test database marker does not match this explicit test environment.",
    );
  }
}

/** Every connection used for fixture writes or cleanup must first pass identity and marker checks. */
export async function openGuardedTestPool(
  source: Record<string, string | undefined> = process.env,
) {
  const config = testDatabaseConfig(source);
  const pool = createPool(config);
  try {
    await verifyIdentity(pool, config);
    await verifyMarker(pool, config);
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}

/** Explicit opt-in initialization only: an existing nonempty, unmarked database is never adopted or reset. */
export async function initializeTestDatabase() {
  const config = testDatabaseConfig();
  const pool = createPool(config);
  try {
    await verifyIdentity(pool, config);
    const marker = await pool.query<{ marker: string | null }>(
      "SELECT to_regclass('mudflow_test.environment') AS marker",
    );
    if (marker.rows[0]?.marker) return await verifyMarker(pool, config);
    const tables = await pool.query<{ occupied: boolean }>(`SELECT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind IN ('r', 'p') AND n.nspname NOT LIKE 'pg_%' AND n.nspname <> 'information_schema'
    ) AS occupied`);
    if (tables.rows[0]?.occupied)
      throw new Error(
        "Refusing to mark an existing nonempty database as a test database.",
      );
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("CREATE SCHEMA mudflow_test");
      await client.query(
        "CREATE TABLE mudflow_test.environment (purpose text PRIMARY KEY, token text NOT NULL, database_name text NOT NULL, role_name text NOT NULL)",
      );
      await client.query(
        "INSERT INTO mudflow_test.environment VALUES ($1, $2, $3, $4)",
        ["wellbore-tests", config.token, config.database, config.role],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}
