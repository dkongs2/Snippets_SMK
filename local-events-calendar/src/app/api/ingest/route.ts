import { auth } from "@/lib/auth";
import { runIngestion } from "@/lib/ingestion/orchestrator";
import { NextResponse } from "next/server";

export async function POST() {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runIngestion();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error: "Ingestion failed",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
