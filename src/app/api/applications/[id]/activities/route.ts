import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { activities } from "@/db/schema";

const activitySchema = z.object({
  type: z.enum(["note", "follow_up"]).default("note"),
  message: z.string().trim().min(1).max(1000),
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
    const parsed = activitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid activity payload" }, { status: 400 });
    }

    const db = getDb();
    const [created] = await db
      .insert(activities)
      .values({
        applicationId,
        type: parsed.data.type,
        message: parsed.data.message,
      })
      .returning();

    return NextResponse.json({ activity: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to log activity" },
      { status: 500 }
    );
  }
}
