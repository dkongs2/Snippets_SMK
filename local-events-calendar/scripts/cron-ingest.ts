import cron from "node-cron";

const CRON_SECRET = process.env.CRON_SECRET;
const APP_URL = process.env.APP_URL || "http://localhost:3000";

if (!CRON_SECRET) {
  console.error("CRON_SECRET is required");
  process.exit(1);
}

// Run daily at 7 AM
cron.schedule("0 7 * * *", async () => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] Starting daily ingestion...`);

  try {
    const res = await fetch(`${APP_URL}/api/cron`, {
      method: "POST",
      headers: { "x-cron-secret": CRON_SECRET },
    });

    const data = await res.json();
    console.log(`[${timestamp}] Ingestion response (${res.status}):`, data);
  } catch (err) {
    console.error(`[${timestamp}] Ingestion failed:`, err);
  }
});

console.log("Cron scheduler started. Daily ingestion scheduled for 7:00 AM.");
