import { db } from "@/lib/db";
import { events, creators } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [event] = await db
    .select({
      id: events.id,
      title: events.title,
      description: events.description,
      location: events.location,
      startTime: events.startTime,
      endTime: events.endTime,
      isAllDay: events.isAllDay,
      url: events.url,
      imageUrl: events.imageUrl,
      tags: events.tags,
      confidence: events.confidence,
      creatorName: creators.name,
      creatorSourceType: creators.sourceType,
      createdAt: events.createdAt,
    })
    .from(events)
    .leftJoin(creators, eq(events.creatorId, creators.id))
    .where(eq(events.id, id))
    .limit(1);

  if (!event) notFound();

  const start = new Date(event.startTime);
  const dateStr = start.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = event.isAllDay
    ? "All day"
    : start.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      });

  return (
    <div className="max-w-2xl">
      <Link
        href="/events"
        className="text-sm text-blue-600 hover:underline mb-4 inline-block"
      >
        Back to events
      </Link>

      <h2 className="text-2xl font-bold mb-2">{event.title}</h2>

      <div className="space-y-2 text-gray-600 mb-4">
        <div>{dateStr}</div>
        <div>{timeStr}</div>
        {event.location && <div>{event.location}</div>}
        {event.creatorName && (
          <div className="text-sm text-gray-400">
            Found via {event.creatorName} ({event.creatorSourceType})
          </div>
        )}
      </div>

      {event.description && (
        <p className="text-gray-700 mb-4 whitespace-pre-line">
          {event.description}
        </p>
      )}

      {event.url && (
        <a
          href={event.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 mb-4"
        >
          More info
        </a>
      )}

      {event.tags && event.tags.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-4">
          {event.tags.map((tag: string) => (
            <span
              key={tag}
              className="text-sm px-2 py-1 bg-gray-100 rounded text-gray-600"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {event.confidence !== null && (
        <div className="text-xs text-gray-400">
          Extraction confidence: {Math.round(event.confidence * 100)}%
        </div>
      )}
    </div>
  );
}
