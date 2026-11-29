import { describe, expect, it } from "bun:test";
import { testDatabaseConfig } from "./test-database";

const dedicated = {
  TEST_DATABASE_URL:
    "postgres://restricted:unused@localhost:55439/mud_flow_test",
  TEST_DATABASE_TOKEN: "a-dedicated-test-marker-at-least-32-characters",
};

describe("test database configuration safeguards", () => {
  it("never falls back to the application database URL", () => {
    expect(() =>
      testDatabaseConfig({ DATABASE_URL: dedicated.TEST_DATABASE_URL }),
    ).toThrow("TEST_DATABASE_URL");
  });
  it("requires both explicit target and independent guard token", () => {
    expect(() =>
      testDatabaseConfig({ TEST_DATABASE_URL: dedicated.TEST_DATABASE_URL }),
    ).toThrow("TEST_DATABASE_TOKEN");
    expect(() =>
      testDatabaseConfig({ ...dedicated, TEST_DATABASE_TOKEN: "short" }),
    ).toThrow("32 characters");
  });
  it("refuses production mode and connection URL options", () => {
    expect(() =>
      testDatabaseConfig({ ...dedicated, NODE_ENV: "production" }),
    ).toThrow("production");
    expect(() =>
      testDatabaseConfig({
        ...dedicated,
        TEST_DATABASE_URL: `${dedicated.TEST_DATABASE_URL}?options=-csearch_path=development`,
      }),
    ).toThrow("query options");
  });
  it("requires a test database name and explicit role", () => {
    expect(() =>
      testDatabaseConfig({
        ...dedicated,
        TEST_DATABASE_URL: "postgres://restricted:unused@localhost/development",
      }),
    ).toThrow("_test");
    expect(() =>
      testDatabaseConfig({
        ...dedicated,
        TEST_DATABASE_URL: "postgres://localhost/mud_flow_test",
      }),
    ).toThrow("dedicated role");
    expect(testDatabaseConfig(dedicated)).toMatchObject({
      database: "mud_flow_test",
      role: "restricted",
    });
  });
});
