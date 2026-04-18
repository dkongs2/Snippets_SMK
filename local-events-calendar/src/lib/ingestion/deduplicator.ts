import { createHash } from "crypto";

export function computeDedupeHash(
  title: string,
  startTime: string,
  location: string | null
): string {
  const normalized = [
    title.toLowerCase().trim(),
    startTime.slice(0, 10), // Just the date portion for dedup
    (location || "").toLowerCase().trim(),
  ].join("|");

  return createHash("sha256").update(normalized).digest("hex");
}
