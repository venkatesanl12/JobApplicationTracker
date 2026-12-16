import { afterEach, describe, expect, it } from "vitest";
import {
  DELETE as deleteInterview,
  PATCH as patchInterview,
  POST as createInterview,
} from "@/app/api/applications/[id]/interviews/route";
import { GET as getWorkspace } from "@/app/api/workspace/route";
import type { ApplicationDTO } from "@/lib/types";
import { cleanupTestApplication, createTestApplication, jsonReq, routeParams } from "./helpers";

describe("Interviews & Schedule — Functional Integration", () => {
  let appId: number | null = null;

  afterEach(async () => {
    await cleanupTestApplication(appId);
    appId = null;
  });

  it("schedules an interview, logs an interview activity, transitions status, and deletes cleanly", async () => {
    const app = await createTestApplication({ stageId: "interview" });
    appId = app.id;

    const scheduledAt = new Date(Date.now() + 2 * 86400_000).toISOString();
    const createRes = await createInterview(
      jsonReq(`http://localhost/api/applications/${app.id}/interviews`, "POST", {
        title: "System Design Round",
        scheduledAt,
        durationMinutes: 60,
        format: "video",
        interviewer: "Jordan Lee",
        meetingLink: "https://meet.example.com/sys-design",
        prepNotes: "Review distributed caching",
      }),
      routeParams(app.id)
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()).interview;
    expect(created.status).toBe("scheduled");
    expect(created.durationMinutes).toBe(60);

    // Update status to completed with feedback notes
    const patchRes = await patchInterview(
      jsonReq(`http://localhost/api/applications/${app.id}/interviews`, "PATCH", {
        interviewId: created.id,
        status: "completed",
        feedbackNotes: "Strong architecture trade-offs discussion",
      }),
      routeParams(app.id)
    );
    expect(patchRes.status).toBe(200);
    const updated = (await patchRes.json()).interview;
    expect(updated.status).toBe("completed");
    expect(updated.feedbackNotes).toBe("Strong architecture trade-offs discussion");

    // Verify nested interview & logged activity in workspace
    const ws = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    const stored = ws.applications.find((a) => a.id === app.id);
    expect(stored?.interviews).toHaveLength(1);
    expect(stored?.interviews[0].status).toBe("completed");
    expect(
      stored?.activities.some(
        (act) => act.type === "interview" && act.message.includes("System Design Round")
      )
    ).toBe(true);

    // Delete interview
    const delRes = await deleteInterview(
      new Request(
        `http://localhost/api/applications/${app.id}/interviews?interviewId=${created.id}`,
        { method: "DELETE" }
      ),
      routeParams(app.id)
    );
    expect(delRes.status).toBe(200);

    const wsAfter = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    const storedAfter = wsAfter.applications.find((a) => a.id === app.id);
    expect(storedAfter?.interviews).toHaveLength(0);
  });

  it("validates invalid date, duration bounds, and mismatched interviewId", async () => {
    const app = await createTestApplication();
    appId = app.id;

    const badDate = await createInterview(
      jsonReq(`http://localhost/api/applications/${app.id}/interviews`, "POST", {
        title: "Bad Date Round",
        scheduledAt: "not-a-valid-date",
      }),
      routeParams(app.id)
    );
    expect(badDate.status).toBe(400);

    const badDuration = await createInterview(
      jsonReq(`http://localhost/api/applications/${app.id}/interviews`, "POST", {
        title: "Too Short",
        scheduledAt: new Date().toISOString(),
        durationMinutes: 5,
      }),
      routeParams(app.id)
    );
    expect(badDuration.status).toBe(400);

    const missingInterview = await patchInterview(
      jsonReq(`http://localhost/api/applications/${app.id}/interviews`, "PATCH", {
        interviewId: 9999999,
        status: "cancelled",
      }),
      routeParams(app.id)
    );
    expect(missingInterview.status).toBe(404);
  });
});
