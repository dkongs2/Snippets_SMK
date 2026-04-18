import {
  pgTable,
  uuid,
  text,
  timestamp,
  varchar,
  jsonb,
  boolean,
  integer,
  pgEnum,
  uniqueIndex,
  real,
} from "drizzle-orm/pg-core";

export const sourceTypeEnum = pgEnum("source_type", [
  "email",
  "instagram",
  "tiktok",
]);

export const ingestionStatusEnum = pgEnum("ingestion_status", [
  "pending",
  "processing",
  "completed",
  "failed",
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  hashedPassword: text("hashed_password").notNull(),
  name: varchar("name", { length: 255 }),
  icalToken: uuid("ical_token").defaultRandom().notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const creators = pgTable("creators", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  sourceType: sourceTypeEnum("source_type").notNull(),
  sourceConfig: jsonb("source_config").notNull().$type<Record<string, string>>(),
  enabled: boolean("enabled").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const rawContent = pgTable(
  "raw_content",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    creatorId: uuid("creator_id")
      .references(() => creators.id, { onDelete: "cascade" })
      .notNull(),
    sourceType: sourceTypeEnum("source_type").notNull(),
    externalId: varchar("external_id", { length: 512 }),
    content: text("content").notNull(),
    contentMetadata: jsonb("content_metadata").$type<Record<string, unknown>>(),
    fetchedAt: timestamp("fetched_at").defaultNow().notNull(),
    processingStatus: ingestionStatusEnum("processing_status")
      .default("pending")
      .notNull(),
    processingError: text("processing_error"),
  },
  (table) => [
    uniqueIndex("raw_content_external_id_idx").on(
      table.creatorId,
      table.externalId
    ),
  ]
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    rawContentId: uuid("raw_content_id").references(() => rawContent.id, {
      onDelete: "set null",
    }),
    creatorId: uuid("creator_id")
      .references(() => creators.id, { onDelete: "cascade" })
      .notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    description: text("description"),
    location: varchar("location", { length: 500 }),
    startTime: timestamp("start_time").notNull(),
    endTime: timestamp("end_time"),
    isAllDay: boolean("is_all_day").default(false).notNull(),
    url: varchar("url", { length: 2048 }),
    imageUrl: varchar("image_url", { length: 2048 }),
    tags: jsonb("tags").$type<string[]>().default([]),
    confidence: real("confidence"),
    dedupeHash: varchar("dedupe_hash", { length: 64 }).unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("events_dedupe_idx").on(table.dedupeHash)]
);

export const ingestionRuns = pgTable("ingestion_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  status: ingestionStatusEnum("status").default("pending").notNull(),
  creatorsProcessed: integer("creators_processed").default(0),
  rawContentFetched: integer("raw_content_fetched").default(0),
  eventsExtracted: integer("events_extracted").default(0),
  errors: jsonb("errors")
    .$type<Array<{ creatorId: string; error: string }>>()
    .default([]),
});
