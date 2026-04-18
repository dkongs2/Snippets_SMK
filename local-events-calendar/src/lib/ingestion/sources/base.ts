export interface RawContentItem {
  externalId: string;
  content: string;
  contentMetadata: Record<string, unknown>;
  fetchedAt: Date;
}

export interface ContentSource {
  type: "email" | "instagram" | "tiktok";
  fetch(config: Record<string, string>): Promise<RawContentItem[]>;
}
