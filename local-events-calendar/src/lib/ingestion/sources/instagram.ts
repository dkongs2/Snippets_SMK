import type { ContentSource, RawContentItem } from "./base";

const APIFY_BASE = "https://api.apify.com/v2";

export class InstagramSource implements ContentSource {
  type = "instagram" as const;

  async fetch(config: Record<string, string>): Promise<RawContentItem[]> {
    const token = process.env.APIFY_API_TOKEN;
    if (!token) throw new Error("APIFY_API_TOKEN is required");

    const handle = config.handle;
    if (!handle) throw new Error("Instagram handle is required in config");

    const actorId = "apify~instagram-scraper";
    const input = {
      directUrls: [`https://www.instagram.com/${handle}/`],
      resultsLimit: 20,
      resultsType: "posts",
    };

    // Start the actor run
    const runRes = await fetch(
      `${APIFY_BASE}/acts/${actorId}/runs?token=${token}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }
    );
    if (!runRes.ok) {
      throw new Error(`Apify run failed: ${runRes.status} ${await runRes.text()}`);
    }
    const run = await runRes.json();
    const runId = run.data.id;

    // Poll until complete
    let status = run.data.status;
    while (status === "RUNNING" || status === "READY") {
      await new Promise((r) => setTimeout(r, 5000));
      const statusRes = await fetch(
        `${APIFY_BASE}/actor-runs/${runId}?token=${token}`
      );
      const statusData = await statusRes.json();
      status = statusData.data.status;
    }

    if (status !== "SUCCEEDED") {
      throw new Error(`Apify run finished with status: ${status}`);
    }

    // Fetch results
    const datasetId = run.data.defaultDatasetId;
    const dataRes = await fetch(
      `${APIFY_BASE}/datasets/${datasetId}/items?token=${token}`
    );
    const posts = await dataRes.json();

    return posts.map((post: Record<string, unknown>) => ({
      externalId: (post.shortCode || post.id) as string,
      content: (post.caption || "") as string,
      contentMetadata: {
        shortCode: post.shortCode,
        timestamp: post.timestamp,
        likesCount: post.likesCount,
        commentsCount: post.commentsCount,
        displayUrl: post.displayUrl,
        url: post.url,
        ownerUsername: post.ownerUsername,
      },
      fetchedAt: new Date(),
    }));
  }
}
