import { NextResponse } from "next/server";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { activities, applications, stages } from "@/db/schema";

const applicationInputSchema = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(160),
  stageId: z.string().trim().min(1).default("wishlist"),
  workMode: z.enum(["remote", "hybrid", "onsite"]).default("remote"),
  location: z.string().trim().max(120).nullable().optional(),
  salaryMin: z.number().int().min(0).nullable().optional(),
  salaryMax: z.number().int().min(0).nullable().optional(),
  salaryCurrency: z.string().trim().min(3).max(6).default("USD"),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  jobUrl: z.string().trim().max(500).nullable().optional(),
  source: z.string().trim().max(80).nullable().optional(),
  resumeVersion: z.string().trim().max(120).nullable().optional(),
  coverLetterVersion: z.string().trim().max(120).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional().default([]),
  description: z.string().max(8000).nullable().optional(),
  notes: z.string().max(8000).nullable().optional(),
  appliedAt: z.string().nullable().optional(),
  followUpAt: z.string().nullable().optional(),
});

const bulkImportSchema = z.object({
  items: z.array(applicationInputSchema).min(1).max(200),
});

function parseOptionalDate(val: string | null | undefined): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function POST(req: Request) {
  const startedAt = performance.now();
  try {
    const body = await req.json();
    const db = getDb();

    if (Array.isArray(body?.items)) {
      const parsedBulk = bulkImportSchema.safeParse(body);
      if (!parsedBulk.success) {
        return NextResponse.json(
          { error: "Invalid import payload", details: parsedBulk.error.flatten() },
          { status: 400 }
        );
      }

      const validStages = await db.select().from(stages);
      const stageIds = new Set(validStages.map((s) => s.id));
      const fallbackStageId = validStages[0]?.id ?? "wishlist";

      const createdRows = await db
        .insert(applications)
        .values(
          parsedBulk.data.items.map((item, idx) => ({
            company: item.company,
            role: item.role,
            stageId: stageIds.has(item.stageId) ? item.stageId : fallbackStageId,
            position: idx,
            workMode: item.workMode,
            location: item.location ?? null,
            salaryMin: item.salaryMin ?? null,
            salaryMax: item.salaryMax ?? null,
            salaryCurrency: item.salaryCurrency,
            priority: item.priority,
            jobUrl: item.jobUrl ?? null,
            source: item.source ?? null,
            resumeVersion: item.resumeVersion ?? null,
            coverLetterVersion: item.coverLetterVersion ?? null,
            tags: item.tags,
            description: item.description ?? null,
            notes: item.notes ?? null,
            appliedAt: parseOptionalDate(item.appliedAt),
            followUpAt: parseOptionalDate(item.followUpAt),
          }))
        )
        .returning();

      await db.insert(activities).values(
        createdRows.map((row) => ({
          applicationId: row.id,
          type: "created",
          message: `Imported ${row.role} at ${row.company}`,
        }))
      );

      metric("applications.imported", createdRows.length, { outcome: "success" });
      return NextResponse.json({ importedCount: createdRows.length }, { status: 201 });
    }

    const parsed = applicationInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid application payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const [{ maxPos }] = await db
      .select({ maxPos: sql<number>`coalesce(max(${applications.position}), -1)::int` })
      .from(applications)
      .where(eq(applications.stageId, data.stageId));

    const [created] = await db
      .insert(applications)
      .values({
        company: data.company,
        role: data.role,
        stageId: data.stageId,
        position: maxPos + 1,
        workMode: data.workMode,
        location: data.location || null,
        salaryMin: data.salaryMin ?? null,
        salaryMax: data.salaryMax ?? null,
        salaryCurrency: data.salaryCurrency,
        priority: data.priority,
        jobUrl: data.jobUrl || null,
        source: data.source || null,
        resumeVersion: data.resumeVersion || null,
        coverLetterVersion: data.coverLetterVersion || null,
        tags: data.tags,
        description: data.description || null,
        notes: data.notes || null,
        appliedAt:
          parseOptionalDate(data.appliedAt) ??
          (data.stageId !== "wishlist" ? new Date() : null),
        followUpAt: parseOptionalDate(data.followUpAt),
      })
      .returning();

    await db.insert(activities).values({
      applicationId: created.id,
      type: "created",
      message: `Added ${created.role} at ${created.company}`,
    });

    metric("applications.created", 1, { outcome: "success", stage: created.stageId });
    return NextResponse.json({ application: created }, { status: 201 });
  } catch (error) {
    metric("applications.created", 1, { outcome: "error" });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create application" },
      { status: 500 }
    );
  } finally {
    metric("applications.create_duration_ms", performance.now() - startedAt);
  }
}
