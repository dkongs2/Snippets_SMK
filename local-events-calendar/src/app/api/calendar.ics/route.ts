import { db } from "@/lib/db";
import { events, users, creators } from "@/lib/db/schema";
import { eq, gte } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import ical, { ICalCalendarMethod } from "ical-generator";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.json(
      { error: "Token is required" },
      { status: 401 }
    );
  }

  // Validate token against users table
  const [user] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.icalToken, token))
    .limit(1);

  if (!user) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  // Fetch events from last 30 days forward
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const rows = await db
    .select({
      id: events.id,
      title: events.title,
      description: events.description,
      location: events.location,
      startTime: events.startTime,
      endTime: events.endTime,
      isAllDay: events.isAllDay,
      url: events.url,
      creatorName: creators.name,
    })
    .from(events)
    .leftJoin(creators, eq(events.creatorId, creators.id))
    .where(gte(events.startTime, since));

  const calendar = ical({
    name: "Local Events",
    method: ICalCalendarMethod.PUBLISH,
    ttl: 3600,
  });

  for (const evt of rows) {
    const description = [
      evt.description,
      evt.creatorName ? `Source: ${evt.creatorName}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");

    calendar.createEvent({
      id: evt.id,
      start: evt.startTime,
      end: evt.endTime ?? undefined,
      allDay: evt.isAllDay,
      summary: evt.title,
      description: description || undefined,
      location: evt.location ?? undefined,
      url: evt.url ?? undefined,
    });
  }

  return new NextResponse(calendar.toString(), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="local-events.ics"',
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
