CREATE TYPE "public"."daily_report_status" AS ENUM('draft', 'finalized');
--> statement-breakpoint
CREATE TABLE "daily_reports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "well_id" uuid NOT NULL,
  "report_date" date NOT NULL,
  "report_no" integer NOT NULL,
  "status" "public"."daily_report_status" DEFAULT 'draft' NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "payload" jsonb NOT NULL,
  "snapshot" jsonb NOT NULL,
  "review_note" text,
  "finalized_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "dmr_well_date_unique" UNIQUE("well_id", "report_date"),
  CONSTRAINT "dmr_well_number_unique" UNIQUE("well_id", "report_no"),
  CONSTRAINT "dmr_number_valid" CHECK ("daily_reports"."report_no" BETWEEN 1 AND 1000000),
  CONSTRAINT "dmr_version_valid" CHECK ("daily_reports"."version" > 0),
  CONSTRAINT "dmr_payload_object" CHECK (jsonb_typeof("daily_reports"."payload") = 'object'),
  CONSTRAINT "dmr_snapshot_object" CHECK (jsonb_typeof("daily_reports"."snapshot") = 'object'),
  CONSTRAINT "dmr_final_state" CHECK (("daily_reports"."status" = 'draft' AND "daily_reports"."finalized_at" IS NULL AND "daily_reports"."review_note" IS NULL) OR ("daily_reports"."status" = 'finalized' AND "daily_reports"."finalized_at" IS NOT NULL AND "daily_reports"."review_note" IS NOT NULL AND "daily_reports"."review_note" ~ '[^[:space:]]'))
);
--> statement-breakpoint
ALTER TABLE "daily_reports" ADD CONSTRAINT "dmr_well_fk" FOREIGN KEY ("well_id") REFERENCES "public"."wells"("id") ON DELETE no action ON UPDATE no action;
