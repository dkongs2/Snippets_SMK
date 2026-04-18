import type { ContentSource, RawContentItem } from "./base";

const APIFY_BASE = "https://api.apify.com/v2";

export class TikTokSource implements ContentSource {
  type = "tiktok" as const;

  async fetch(config: Record<string, string>): Promise<RawContentItem[]> {
    const token = process.env.APIFY_API_TOKEN;
    if (!token) throw new Error("APIFY_API_TOKEN is required");

    const handle = config.handle;
    if (!handle) throw new Error("TikTok handle is required in config");

    const actorId = "clockworks~tiktok-scraper";
    const input = {
      profiles: [handle],
      resultsPerPage: 20,
      shouldDownloadVideos: false,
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
    const videos = await dataRes.json();

    return videos.map((video: Record<string, unknown>) => ({
      externalId: (video.id || video.videoId) as string,
      content: (video.text || video.desc || "") as string,
      contentMetadata: {
        videoId: video.id || video.videoId,
        createTime: video.createTime,
        diggCount: video.diggCount,
        shareCount: video.shareCount,
        playCount: video.playCount,
        webVideoUrl: video.webVideoUrl,
        authorMeta: video.authorMeta,
      },
      fetchedAt: new Date(),
    }));
  }
}
