import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { getWorkspaceData } from "@/lib/queries";
import { isDatabaseConfigured } from "@/db";

export async function GET() {
  const startedAt = performance.now();

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 503 }
    );
  }

  try {
    const data = await getWorkspaceData();
    metric("workspace.loaded", 1, { outcome: "success" });
    return NextResponse.json(data);
  } catch (error) {
    metric("workspace.loaded", 1, { outcome: "error" });
    console.error("Failed to load workspace:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load workspace" },
      { status: 500 }
    );
  } finally {
    metric("workspace.duration_ms", performance.now() - startedAt);
  }
}
