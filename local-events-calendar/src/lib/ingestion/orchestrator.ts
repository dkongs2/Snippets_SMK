import { db } from "../db";
import { rawContent, events, ingestionRuns, creators } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { getEnabledCreators } from "../creators";
import { EmailSource } from "./sources/email";
import { InstagramSource } from "./sources/instagram";
import { TikTokSource } from "./sources/tiktok";
import { extractEvents } from "./extractor";
import { computeDedupeHash } from "./deduplicator";
import type { ContentSource } from "./sources/base";

const sources: Record<string, ContentSource> = {
  email: new EmailSource(),
  instagram: new InstagramSource(),
  tiktok: new TikTokSource(),
};

export async function runIngestion() {
  const [run] = await db
    .insert(ingestionRuns)
    .values({ status: "processing" })
    .returning();

  let creatorsProcessed = 0;
  let totalRawFetched = 0;
  let totalEventsExtracted = 0;
  const errors: Array<{ creatorId: string; error: string }> = [];

  try {
    const enabledCreators = await getEnabledCreators();

    for (const creator of enabledCreators) {
      try {
        const source = sources[creator.sourceType];
        if (!source) {
          errors.push({
            creatorId: creator.id,
            error: `Unknown source type: ${creator.sourceType}`,
          });
          continue;
        }

        // Fetch raw content
        const items = await source.fetch(creator.sourceConfig);
        let newItems = 0;

        for (const item of items) {
          // Skip if we already have this content
          const [existing] = await db
            .select({ id: rawContent.id })
            .from(rawContent)
            .where(
              and(
                eq(rawContent.creatorId, creator.id),
                eq(rawContent.externalId, item.externalId)
              )
            )
            .limit(1);

          if (existing) continue;

          // Insert raw content
          const [inserted] = await db
            .insert(rawContent)
            .values({
              creatorId: creator.id,
              sourceType: creator.sourceType,
              externalId: item.externalId,
              content: item.content,
              contentMetadata: item.contentMetadata,
              fetchedAt: item.fetchedAt,
              processingStatus: "pending",
            })
            .returning();

          newItems++;

          // Extract events from this content
          try {
            const extracted = await extractEvents(
              item.content,
              `${creator.name} (${creator.sourceType})`
            );

            for (const evt of extracted) {
              const hash = computeDedupeHash(
                evt.title,
                evt.startTime,
                evt.location
              );

              // Skip if event already exists (same title + date + location)
              const [existingEvent] = await db
                .select({ id: events.id })
                .from(events)
                .where(eq(events.dedupeHash, hash))
                .limit(1);

              if (existingEvent) continue;

              await db.insert(events).values({
                rawContentId: inserted.id,
                creatorId: creator.id,
                title: evt.title,
                description: evt.description,
                location: evt.location,
                startTime: new Date(evt.startTime),
                endTime: evt.endTime ? new Date(evt.endTime) : null,
                isAllDay: evt.isAllDay,
                url: evt.url,
                tags: evt.tags,
                confidence: evt.confidence,
                dedupeHash: hash,
              });

              totalEventsExtracted++;
            }

            await db
              .update(rawContent)
              .set({ processingStatus: "completed" })
              .where(eq(rawContent.id, inserted.id));
          } catch (extractErr) {
            await db
              .update(rawContent)
              .set({
                processingStatus: "failed",
                processingError:
                  extractErr instanceof Error
                    ? extractErr.message
                    : String(extractErr),
              })
              .where(eq(rawContent.id, inserted.id));

            errors.push({
              creatorId: creator.id,
              error: `Extraction failed: ${extractErr instanceof Error ? extractErr.message : String(extractErr)}`,
            });
          }
        }

        totalRawFetched += newItems;
        creatorsProcessed++;
      } catch (creatorErr) {
        errors.push({
          creatorId: creator.id,
          error:
            creatorErr instanceof Error
              ? creatorErr.message
              : String(creatorErr),
        });
      }
    }

    await db
      .update(ingestionRuns)
      .set({
        status: "completed",
        completedAt: new Date(),
        creatorsProcessed,
        rawContentFetched: totalRawFetched,
        eventsExtracted: totalEventsExtracted,
        errors,
      })
      .where(eq(ingestionRuns.id, run.id));

    return {
      runId: run.id,
      creatorsProcessed,
      rawContentFetched: totalRawFetched,
      eventsExtracted: totalEventsExtracted,
      errors,
    };
  } catch (err) {
    await db
      .update(ingestionRuns)
      .set({
        status: "failed",
        completedAt: new Date(),
        errors: [
          ...errors,
          {
            creatorId: "system",
            error: err instanceof Error ? err.message : String(err),
          },
        ],
      })
      .where(eq(ingestionRuns.id, run.id));

    throw err;
  }
}
