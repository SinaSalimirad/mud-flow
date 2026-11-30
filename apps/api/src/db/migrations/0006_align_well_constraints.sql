-- The Drizzle migration runner executes this migration in a transaction.
-- Hold the DDL lock through preflight and enforcement so concurrent writes cannot invalidate it.
LOCK TABLE "wells" IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
DO $$
DECLARE
  missing_required bigint;
  blank_names bigint;
BEGIN
  SELECT count(*) INTO missing_required FROM "wells"
  WHERE "designation" IS NULL OR "well_type" IS NULL OR "rig_type" IS NULL OR "spud_date" IS NULL;
  SELECT count(*) INTO blank_names FROM "wells"
  WHERE "name" !~ '[^[:space:]]' OR "rig_name" !~ '[^[:space:]]';
  IF missing_required > 0 OR blank_names > 0 THEN
    RAISE EXCEPTION 'Well migration blocked: % rows have missing required values; % rows have blank names', missing_required, blank_names
      USING HINT = 'Inspect wells by id for NULL designation, well_type, rig_type, or spud_date and whitespace-only name or rig_name. Correct these records using legitimate source data, then retry. No values are generated or deleted by this migration.';
  END IF;
END
$$;--> statement-breakpoint
ALTER TABLE "wells" ALTER COLUMN "designation" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "wells" ALTER COLUMN "well_type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "wells" ALTER COLUMN "spud_date" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "wells" ALTER COLUMN "rig_type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "wells" ADD CONSTRAINT "wells_name_not_blank" CHECK ("wells"."name" ~ '[^[:space:]]');--> statement-breakpoint
ALTER TABLE "wells" ADD CONSTRAINT "wells_rig_name_not_blank" CHECK ("wells"."rig_name" ~ '[^[:space:]]');
