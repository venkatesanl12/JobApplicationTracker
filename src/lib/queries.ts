import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { applications, stages } from "@/db/schema";
import { ensureSeedData } from "@/db/seed";
import type { ApplicationDTO, StageDTO } from "./types";

export async function getWorkspaceData(): Promise<{
  stages: StageDTO[];
  applications: ApplicationDTO[];
}> {
  await ensureSeedData();
  const db = getDb();

  const stageRows = await db
    .select()
    .from(stages)
    .orderBy(asc(stages.position));

  const appRows = await db.query.applications.findMany({
    where: eq(applications.archived, false),
    orderBy: [asc(applications.position), desc(applications.updatedAt)],
    with: {
      contacts: {
        orderBy: (c, { asc: ascFn }) => [ascFn(c.createdAt)],
      },
      interviews: {
        orderBy: (i, { asc: ascFn }) => [ascFn(i.scheduledAt)],
      },
      activities: {
        orderBy: (a, { desc: descFn }) => [descFn(a.createdAt)],
      },
    },
  });

  return {
    stages: stageRows.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      position: s.position,
      isTerminal: s.isTerminal,
    })),
    applications: appRows.map((a) => ({
      id: a.id,
      company: a.company,
      role: a.role,
      stageId: a.stageId,
      position: a.position,
      workMode: a.workMode,
      location: a.location,
      salaryMin: a.salaryMin,
      salaryMax: a.salaryMax,
      salaryCurrency: a.salaryCurrency,
      priority: a.priority,
      jobUrl: a.jobUrl,
      source: a.source,
      resumeVersion: a.resumeVersion,
      coverLetterVersion: a.coverLetterVersion,
      tags: Array.isArray(a.tags) ? a.tags : [],
      description: a.description,
      notes: a.notes,
      appliedAt: a.appliedAt ? a.appliedAt.toISOString() : null,
      followUpAt: a.followUpAt ? a.followUpAt.toISOString() : null,
      archived: a.archived,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
      contacts: a.contacts.map((c) => ({
        id: c.id,
        applicationId: c.applicationId,
        name: c.name,
        role: c.role,
        email: c.email,
        linkedinUrl: c.linkedinUrl,
        notes: c.notes,
        createdAt: c.createdAt.toISOString(),
      })),
      interviews: a.interviews.map((i) => ({
        id: i.id,
        applicationId: i.applicationId,
        title: i.title,
        scheduledAt: i.scheduledAt.toISOString(),
        durationMinutes: i.durationMinutes,
        format: i.format,
        interviewer: i.interviewer,
        meetingLink: i.meetingLink,
        status: i.status,
        prepNotes: i.prepNotes,
        feedbackNotes: i.feedbackNotes,
        createdAt: i.createdAt.toISOString(),
      })),
      activities: a.activities.map((act) => ({
        id: act.id,
        applicationId: act.applicationId,
        type: act.type,
        message: act.message,
        createdAt: act.createdAt.toISOString(),
      })),
    })),
  };
}
