import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { creators } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(creators)
    .orderBy(desc(creators.createdAt));

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { name, sourceType, sourceConfig } = body;

  if (!name || !sourceType || !sourceConfig) {
    return NextResponse.json(
      { error: "name, sourceType, and sourceConfig are required" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(creators)
    .values({ name, sourceType, sourceConfig })
    .returning();

  return NextResponse.json(created, { status: 201 });
}
