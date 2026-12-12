import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import * as schema from "./schema";

type NeonDb = ReturnType<typeof drizzleNeon<typeof schema>>;
type PgDb = ReturnType<typeof drizzlePg<typeof schema>>;
export type AppDb = NeonDb | PgDb;

let _db: AppDb | null = null;
let _pool: Pool | null = null;

/**
 * Lazily initializes the PostgreSQL Drizzle client so `next build` succeeds
 * even when DATABASE_URL is not configured yet at build time.
 * Uses Neon HTTP driver for Neon URLs and node-postgres Pool for standard Postgres.
 */
export function getDb(): AppDb {
  if (_db) return _db;

  const url = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local (local Postgres or Neon) or connect Postgres in Vercel Marketplace."
    );
  }

  const isNeonHttp = url.includes("neon.tech") && !url.includes("localhost");

  if (isNeonHttp) {
    const sql = neon(url);
    _db = drizzleNeon(sql, { schema });
  } else {
    _pool = new Pool({ connectionString: url });
    attachDatabasePool(_pool);
    _db = drizzlePg(_pool, { schema });
  }

  return _db;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL);
}
