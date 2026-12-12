import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { activities, contacts } from "@/db/schema";

const createContactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().max(160).nullable().optional(),
  linkedinUrl: z.string().trim().max(400).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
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
    const parsed = createContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid contact payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(contacts)
      .values({
        applicationId,
        name: parsed.data.name,
        role: parsed.data.role || null,
        email: parsed.data.email || null,
        linkedinUrl: parsed.data.linkedinUrl || null,
        notes: parsed.data.notes || null,
      })
      .returning();

    await db.insert(activities).values({
      applicationId,
      type: "note",
      message: `Added contact ${created.name}${created.role ? ` (${created.role})` : ""}`,
    });

    return NextResponse.json({ contact: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to add contact" },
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
    const contactId = Number(searchParams.get("contactId"));
    if (!Number.isInteger(applicationId) || !Number.isInteger(contactId)) {
      return NextResponse.json({ error: "Invalid ids" }, { status: 400 });
    }

    const db = getDb();
    await db
      .delete(contacts)
      .where(and(eq(contacts.id, contactId), eq(contacts.applicationId, applicationId)));

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete contact" },
      { status: 500 }
    );
  }
}
