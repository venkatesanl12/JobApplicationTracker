import { expect, test } from "@playwright/test";
import type { ApplicationDTO } from "../../src/lib/types";
import { cleanupTestApplication, createTestApplication } from "./helpers";

test.describe("Interviews & Schedule — Functional Integration", () => {
  let appId: number | null = null;

  test.afterEach(async ({ request }) => {
    await cleanupTestApplication(request, appId);
    appId = null;
  });

  test("schedules an interview, logs an interview activity, transitions status, and deletes cleanly", async ({
    request,
  }) => {
    const app = await createTestApplication(request, { stageId: "interview" });
    appId = app.id;

    const scheduledAt = new Date(Date.now() + 2 * 86400_000).toISOString();
    const createRes = await request.post(`/api/applications/${app.id}/interviews`, {
      data: {
        title: "System Design Round",
        scheduledAt,
        durationMinutes: 60,
        format: "video",
        interviewer: "Jordan Lee",
        meetingLink: "https://meet.example.com/sys-design",
        prepNotes: "Review distributed caching",
      },
    });
    expect(createRes.status()).toBe(201);
    const created = (await createRes.json()).interview;
    expect(created.status).toBe("scheduled");
    expect(created.durationMinutes).toBe(60);

    const patchRes = await request.patch(`/api/applications/${app.id}/interviews`, {
      data: {
        interviewId: created.id,
        status: "completed",
        feedbackNotes: "Strong architecture trade-offs discussion",
      },
    });
    expect(patchRes.status()).toBe(200);
    const updated = (await patchRes.json()).interview;
    expect(updated.status).toBe("completed");
    expect(updated.feedbackNotes).toBe("Strong architecture trade-offs discussion");

    const ws = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    const stored = ws.applications.find((a) => a.id === app.id);
    expect(stored?.interviews).toHaveLength(1);
    expect(stored?.interviews[0].status).toBe("completed");
    expect(
      stored?.activities.some(
        (act) => act.type === "interview" && act.message.includes("System Design Round")
      )
    ).toBe(true);

    const delRes = await request.delete(
      `/api/applications/${app.id}/interviews?interviewId=${created.id}`
    );
    expect(delRes.status()).toBe(200);

    const wsAfter = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    const storedAfter = wsAfter.applications.find((a) => a.id === app.id);
    expect(storedAfter?.interviews).toHaveLength(0);
  });

  test("validates invalid date, duration bounds, and mismatched interviewId", async ({
    request,
  }) => {
    const app = await createTestApplication(request);
    appId = app.id;

    const badDate = await request.post(`/api/applications/${app.id}/interviews`, {
      data: { title: "Bad Date Round", scheduledAt: "not-a-valid-date" },
    });
    expect(badDate.status()).toBe(400);

    const badDuration = await request.post(`/api/applications/${app.id}/interviews`, {
      data: {
        title: "Too Short",
        scheduledAt: new Date().toISOString(),
        durationMinutes: 5,
      },
    });
    expect(badDuration.status()).toBe(400);

    const missingInterview = await request.patch(`/api/applications/${app.id}/interviews`, {
      data: { interviewId: 9999999, status: "cancelled" },
    });
    expect(missingInterview.status()).toBe(404);
  });
});
