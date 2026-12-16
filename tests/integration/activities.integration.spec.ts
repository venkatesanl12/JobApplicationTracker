import { expect, test } from "@playwright/test";
import type { ApplicationDTO } from "../../src/lib/types";
import { cleanupTestApplication, createTestApplication } from "./helpers";

test.describe("Activity Timeline & Audit Trail — Functional Integration", () => {
  let appId: number | null = null;

  test.afterEach(async ({ request }) => {
    await cleanupTestApplication(request, appId);
    appId = null;
  });

  test("records note and follow_up activities alongside automatic stage transitions", async ({
    request,
  }) => {
    const app = await createTestApplication(request, { stageId: "wishlist" });
    appId = app.id;

    await request.patch(`/api/applications/${app.id}`, {
      data: { stageId: "applied" },
    });

    const noteRes = await request.post(`/api/applications/${app.id}/activities`, {
      data: { type: "note", message: "Tailored resume for platform team" },
    });
    expect(noteRes.status()).toBe(201);

    const followUpRes = await request.post(`/api/applications/${app.id}/activities`, {
      data: { type: "follow_up", message: "Sent 1-week check-in email to recruiter" },
    });
    expect(followUpRes.status()).toBe(201);

    const ws = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    const stored = ws.applications.find((a) => a.id === app.id);
    const types = stored?.activities.map((a) => a.type) ?? [];

    expect(types).toContain("created");
    expect(types).toContain("stage_change");
    expect(types).toContain("note");
    expect(types).toContain("follow_up");
  });

  test("rejects empty activity messages and invalid types with 400", async ({ request }) => {
    const app = await createTestApplication(request);
    appId = app.id;

    const emptyMsg = await request.post(`/api/applications/${app.id}/activities`, {
      data: { message: "  " },
    });
    expect(emptyMsg.status()).toBe(400);

    const badType = await request.post(`/api/applications/${app.id}/activities`, {
      data: { type: "invalid_type", message: "Hello" },
    });
    expect(badType.status()).toBe(400);
  });
});
