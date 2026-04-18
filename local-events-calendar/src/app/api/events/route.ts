import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { events, creators } from "@/lib/db/schema";
import { eq, gte, lte, and, desc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = req.nextUrl.searchParams;
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const creatorId = searchParams.get("creatorId");

  const conditions = [];
  if (start) conditions.push(gte(events.startTime, new Date(start)));
  if (end) conditions.push(lte(events.startTime, new Date(end)));
  if (creatorId) conditions.push(eq(events.creatorId, creatorId));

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
      imageUrl: events.imageUrl,
      tags: events.tags,
      confidence: events.confidence,
      creatorId: events.creatorId,
      creatorName: creators.name,
      creatorSourceType: creators.sourceType,
      createdAt: events.createdAt,
    })
    .from(events)
    .leftJoin(creators, eq(events.creatorId, creators.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(events.startTime))
    .limit(500);

  return NextResponse.json(rows);
}
