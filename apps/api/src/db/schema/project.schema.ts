import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  pgEnum,
  pgTable,
  text,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { projectStatuses } from "validation";
import { archived, id, timestamps } from "./_shared/columns";

export const projectStatus = pgEnum("project_status", projectStatuses);

export const projects = pgTable(
  "projects",
  {
    ...id,
    organizationId: uuid().notNull(),
    name: varchar({ length: 255 }).notNull(),
    description: text(),
    status: projectStatus().notNull().default("pending"),
    field: text().notNull(),
    startDate: date(),
    endDate: date(),
    currency: varchar({ length: 3 }),
    ...archived,
    ...timestamps,
  },
  (table) => [
    index("projects_organization_id_idx").on(table.organizationId),
    check("projects_name_not_blank", sql`${table.name} ~ '[^[:space:]]'`),
    check("projects_field_not_blank", sql`${table.field} ~ '[^[:space:]]'`),
    check(
      "projects_dates_in_order",
      sql`${table.endDate} >= ${table.startDate}`,
    ),
    check("projects_currency_format", sql`${table.currency} ~ '^[A-Z]{3}$'`),
  ],
);
