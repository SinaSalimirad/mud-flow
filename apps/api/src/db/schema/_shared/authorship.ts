import { type AnyPgColumn, uuid } from "drizzle-orm/pg-core";

// The caller supplies the UUID reference to avoid a dependency on the users table.
export function authorship(
  userId: () => AnyPgColumn<{ columnType: "PgUUID" }>,
) {
  return {
    created_by: uuid("created_by").references(userId),
    updated_by: uuid("updated_by").references(userId),
  };
}
