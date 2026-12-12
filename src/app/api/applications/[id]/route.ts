import { NextResponse } from "next/server";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { activities, applications, stages } from "@/db/schema";

const updateApplicationSchema = z.object({
  company: z.string().trim().min(1).max(120).optional(),
  role: z.string().trim().min(1).max(160).optional(),
  stageId: z.string().trim().min(1).optional(),
  position: z.number().int().min(0).optional(),
  workMode: z.enum(["remote", "hybrid", "onsite"]).optional(),
  location: z.string().trim().max(120).nullable().optional(),
  salaryMin: z.number().int().min(0).nullable().optional(),
  salaryMax: z.number().int().min(0).nullable().optional(),
  salaryCurrency: z.string().trim().min(3).max(6).optional(),
  priority: z.enum(["high", "medium", "low"]).optional(),
  jobUrl: z.string().trim().max(500).nullable().optional(),
  source: z.string().trim().max(80).nullable().optional(),
  resumeVersion: z.string().trim().max(120).nullable().optional(),
  coverLetterVersion: z.string().trim().max(120).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  description: z.string().max(8000).nullable().optional(),
  notes: z.string().max(8000).nullable().optional(),
  appliedAt: z.string().nullable().optional(),
  followUpAt: z.string().nullable().optional(),
  archived: z.boolean().optional(),
});

function parseOptionalDate(val: string | null | undefined): Date | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();
  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid application id" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateApplicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(applications)
      .where(eq(applications.id, id));

    if (!existing) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    const data = parsed.data;
    const appliedAtVal = parseOptionalDate(data.appliedAt);
    const followUpAtVal = parseOptionalDate(data.followUpAt);

    const stageChanged = data.stageId && data.stageId !== existing.stageId;
    const autoAppliedAt =
      stageChanged &&
      existing.stageId === "wishlist" &&
      data.stageId !== "wishlist" &&
      !existing.appliedAt &&
      appliedAtVal === undefined
        ? new Date()
        : appliedAtVal;

    const [updated] = await db
      .update(applications)
      .set({
        ...(data.company !== undefined ? { company: data.company } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.stageId !== undefined ? { stageId: data.stageId } : {}),
        ...(data.position !== undefined ? { position: data.position } : {}),
        ...(data.workMode !== undefined ? { workMode: data.workMode } : {}),
        ...(data.location !== undefined ? { location: data.location } : {}),
        ...(data.salaryMin !== undefined ? { salaryMin: data.salaryMin } : {}),
        ...(data.salaryMax !== undefined ? { salaryMax: data.salaryMax } : {}),
        ...(data.salaryCurrency !== undefined
          ? { salaryCurrency: data.salaryCurrency }
          : {}),
        ...(data.priority !== undefined ? { priority: data.priority } : {}),
        ...(data.jobUrl !== undefined ? { jobUrl: data.jobUrl } : {}),
        ...(data.source !== undefined ? { source: data.source } : {}),
        ...(data.resumeVersion !== undefined
          ? { resumeVersion: data.resumeVersion }
          : {}),
        ...(data.coverLetterVersion !== undefined
          ? { coverLetterVersion: data.coverLetterVersion }
          : {}),
        ...(data.tags !== undefined ? { tags: data.tags } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(autoAppliedAt !== undefined ? { appliedAt: autoAppliedAt } : {}),
        ...(followUpAtVal !== undefined ? { followUpAt: followUpAtVal } : {}),
        ...(data.archived !== undefined ? { archived: data.archived } : {}),
        updatedAt: new Date(),
      })
      .where(eq(applications.id, id))
      .returning();

    if (stageChanged && data.stageId) {
      const stageRows = await db.select().from(stages);
      const oldName =
        stageRows.find((s) => s.id === existing.stageId)?.name ?? existing.stageId;
      const newName =
        stageRows.find((s) => s.id === data.stageId)?.name ?? data.stageId;

      await db.insert(activities).values({
        applicationId: id,
        type: "stage_change",
        message: `Moved from ${oldName} to ${newName}`,
      });
    }

    metric("applications.updated", 1, {
      outcome: "success",
      stage_changed: stageChanged ? "true" : "false",
    });
    return NextResponse.json({ application: updated });
  } catch (error) {
    metric("applications.updated", 1, { outcome: "error" });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update application" },
      { status: 500 }
    );
  } finally {
    metric("applications.update_duration_ms", performance.now() - startedAt);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid application id" }, { status: 400 });
    }

    const db = getDb();
    await db.delete(applications).where(eq(applications.id, id));
    metric("applications.deleted", 1, { outcome: "success" });
    return NextResponse.json({ ok: true });
  } catch (error) {
    metric("applications.deleted", 1, { outcome: "error" });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete application" },
      { status: 500 }
    );
  }
}
