import { db } from "./db";
import { creators } from "./db/schema";
import { eq } from "drizzle-orm";

export interface CreatorConfig {
  id: string;
  name: string;
  sourceType: "email" | "instagram" | "tiktok";
  sourceConfig: Record<string, string>;
}

export async function getEnabledCreators(): Promise<CreatorConfig[]> {
  const rows = await db
    .select()
    .from(creators)
    .where(eq(creators.enabled, true));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    sourceType: r.sourceType,
    sourceConfig: r.sourceConfig,
  }));
}
