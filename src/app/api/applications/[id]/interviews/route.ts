import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { activities, interviews } from "@/db/schema";

const createInterviewSchema = z.object({
  title: z.string().trim().min(1).max(140),
  scheduledAt: z.string().min(1),
  durationMinutes: z.number().int().min(10).max(480).default(45),
  format: z.enum(["phone", "video", "onsite", "take_home"]).default("video"),
  interviewer: z.string().trim().max(120).nullable().optional(),
  meetingLink: z.string().trim().max(400).nullable().optional(),
  prepNotes: z.string().max(4000).nullable().optional(),
});

const patchInterviewSchema = z.object({
  interviewId: z.number().int().positive(),
  status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
  feedbackNotes: z.string().max(4000).nullable().optional(),
  prepNotes: z.string().max(4000).nullable().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const applicationId = Number(rawId);
    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      return NextResponse.json({ error: "Invalid application id" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = createInterviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid interview payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const scheduledDate = new Date(parsed.data.scheduledAt);
    if (Number.isNaN(scheduledDate.getTime())) {
      return NextResponse.json({ error: "Invalid scheduledAt date" }, { status: 400 });
    }

    const db = getDb();
    const [created] = await db
      .insert(interviews)
      .values({
        applicationId,
        title: parsed.data.title,
        scheduledAt: scheduledDate,
        durationMinutes: parsed.data.durationMinutes,
        format: parsed.data.format,
        interviewer: parsed.data.interviewer || null,
        meetingLink: parsed.data.meetingLink || null,
        prepNotes: parsed.data.prepNotes || null,
        status: "scheduled",
      })
      .returning();

    await db.insert(activities).values({
      applicationId,
      type: "interview",
      message: `Scheduled interview: ${created.title}`,
    });

    return NextResponse.json({ interview: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create interview" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const applicationId = Number(rawId);
    const body = await req.json();
    const parsed = patchInterviewSchema.safeParse(body);
    if (!parsed.success || !Number.isInteger(applicationId)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const db = getDb();
    const { interviewId, ...updates } = parsed.data;
    const [updated] = await db
      .update(interviews)
      .set(updates)
      .where(
        and(eq(interviews.id, interviewId), eq(interviews.applicationId, applicationId))
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Interview not found" }, { status: 404 });
    }

    return NextResponse.json({ interview: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update interview" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const applicationId = Number(rawId);
    const { searchParams } = new URL(req.url);
    const interviewId = Number(searchParams.get("interviewId"));
    if (!Number.isInteger(applicationId) || !Number.isInteger(interviewId)) {
      return NextResponse.json({ error: "Invalid ids" }, { status: 400 });
    }

    const db = getDb();
    await db
      .delete(interviews)
      .where(
        and(eq(interviews.id, interviewId), eq(interviews.applicationId, applicationId))
      );

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete interview" },
      { status: 500 }
    );
  }
}
