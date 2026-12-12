import { NextResponse } from "next/server";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { applications, stages } from "@/db/schema";

const createStageSchema = z.object({
  name: z.string().trim().min(1).max(60),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
  isTerminal: z.boolean().optional().default(false),
});

const patchStageSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60).optional(),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  position: z.number().int().min(0).optional(),
  isTerminal: z.boolean().optional(),
});

export async function GET() {
  const db = getDb();
  const rows = await db.select().from(stages).orderBy(asc(stages.position));
  return NextResponse.json({ stages: rows });
}

export async function POST(req: Request) {
  const startedAt = performance.now();
  try {
    const body = await req.json();
    const parsed = createStageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid stage payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = await db.select().from(stages);
    const maxPos = existing.reduce((max, s) => Math.max(max, s.position), -1);

    const slug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 32);
    const id = `${slug || "stage"}-${Date.now().toString(36)}`;

    const [created] = await db
      .insert(stages)
      .values({
        id,
        name: parsed.data.name,
        color: parsed.data.color,
        position: maxPos + 1,
        isTerminal: parsed.data.isTerminal,
      })
      .returning();

    metric("stages.created", 1, { outcome: "success" });
    return NextResponse.json({ stage: created }, { status: 201 });
  } catch (error) {
    metric("stages.created", 1, { outcome: "error" });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create stage" },
      { status: 500 }
    );
  } finally {
    metric("stages.duration_ms", performance.now() - startedAt);
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = patchStageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid stage update", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const { id, ...updates } = parsed.data;
    const [updated] = await db
      .update(stages)
      .set(updates)
      .where(eq(stages.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Stage not found" }, { status: 404 });
    }
    return NextResponse.json({ stage: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update stage" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing stage id" }, { status: 400 });
    }

    const db = getDb();
    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(applications)
      .where(eq(applications.stageId, id));

    if (total > 0) {
      return NextResponse.json(
        { error: "Move or delete applications in this column before deleting it." },
        { status: 409 }
      );
    }

    await db.delete(stages).where(eq(stages.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete stage" },
      { status: 500 }
    );
  }
}
