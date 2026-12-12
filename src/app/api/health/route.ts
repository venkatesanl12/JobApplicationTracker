import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, dbConfigured: false, error: "DATABASE_URL is not configured" },
      { status: 503 }
    );
  }

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({ ok: true, dbConfigured: true });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        dbConfigured: true,
        error: err instanceof Error ? err.message : "Database connection failed",
      },
      { status: 500 }
    );
  }
}
