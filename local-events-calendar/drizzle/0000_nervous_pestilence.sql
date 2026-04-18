CREATE TYPE "public"."ingestion_status" AS ENUM('pending', 'processing', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."source_type" AS ENUM('email', 'instagram', 'tiktok');--> statement-breakpoint
CREATE TABLE "creators" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"source_type" "source_type" NOT NULL,
	"source_config" jsonb NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"raw_content_id" uuid,
	"creator_id" uuid NOT NULL,
	"title" varchar(500) NOT NULL,
	"description" text,
	"location" varchar(500),
	"start_time" timestamp NOT NULL,
	"end_time" timestamp,
	"is_all_day" boolean DEFAULT false NOT NULL,
	"url" varchar(2048),
	"image_url" varchar(2048),
	"tags" jsonb DEFAULT '[]'::jsonb,
	"confidence" real,
	"dedupe_hash" varchar(64),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "events_dedupe_hash_unique" UNIQUE("dedupe_hash")
);
--> statement-breakpoint
CREATE TABLE "ingestion_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"status" "ingestion_status" DEFAULT 'pending' NOT NULL,
	"creators_processed" integer DEFAULT 0,
	"raw_content_fetched" integer DEFAULT 0,
	"events_extracted" integer DEFAULT 0,
	"errors" jsonb DEFAULT '[]'::jsonb
);
--> statement-breakpoint
CREATE TABLE "raw_content" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_id" uuid NOT NULL,
	"source_type" "source_type" NOT NULL,
	"external_id" varchar(512),
	"content" text NOT NULL,
	"content_metadata" jsonb,
	"fetched_at" timestamp DEFAULT now() NOT NULL,
	"processing_status" "ingestion_status" DEFAULT 'pending' NOT NULL,
	"processing_error" text
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"hashed_password" text NOT NULL,
	"name" varchar(255),
	"ical_token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_ical_token_unique" UNIQUE("ical_token")
);
--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_raw_content_id_raw_content_id_fk" FOREIGN KEY ("raw_content_id") REFERENCES "public"."raw_content"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_creator_id_creators_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raw_content" ADD CONSTRAINT "raw_content_creator_id_creators_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creators"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "events_dedupe_idx" ON "events" USING btree ("dedupe_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "raw_content_external_id_idx" ON "raw_content" USING btree ("creator_id","external_id");