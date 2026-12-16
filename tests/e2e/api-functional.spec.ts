import { expect, test } from "@playwright/test";

test.describe("API Functional Tests (TC-09..TC-22, TC-36..TC-40)", () => {
  test("TC-39: health & workspace endpoints return valid data", async ({ request }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    expect(await health.json()).toEqual({ ok: true, dbConfigured: true });

    const workspace = await request.get("/api/workspace");
    expect(workspace.status()).toBe(200);
    const data = await workspace.json();
    expect(Array.isArray(data.stages)).toBe(true);
    expect(data.stages.length).toBeGreaterThan(0);
    expect(Array.isArray(data.applications)).toBe(true);
  });

  test("TC-40: invalid application IDs and payloads return 400/404", async ({ request }) => {
    const badId = await request.patch("/api/applications/abc", {
      data: { notes: "test" },
    });
    expect(badId.status()).toBe(400);

    const missingId = await request.patch("/api/applications/9999999", {
      data: { notes: "test" },
    });
    expect(missingId.status()).toBe(404);

    const badPayload = await request.post("/api/applications", {
      data: { company: "Test Co", role: "Dev", workMode: "teleport" },
    });
    expect(badPayload.status()).toBe(400);
  });

  test("TC-09/12/14/15/16/17/18: full application, interview, contact, and timeline lifecycle", async ({
    request,
  }) => {
    const uniqueCompany = `E2E-API-${Date.now()}`;
    let appId: number | null = null;

    try {
      // Create in wishlist
      const createRes = await request.post("/api/applications", {
        data: {
          company: uniqueCompany,
          role: "QA Automation Engineer",
          stageId: "wishlist",
          workMode: "remote",
          priority: "high",
          salaryMin: 150000,
          salaryMax: 185000,
          source: "LinkedIn",
          resumeVersion: "QA_Resume_v1.pdf",
          tags: ["Playwright", "E2E"],
        },
      });
      expect(createRes.status()).toBe(201);
      const created = (await createRes.json()).application;
      appId = created.id;
      expect(created.appliedAt).toBeNull();

      // Move from wishlist -> applied (should auto-populate appliedAt + log stage_change)
      const moveRes = await request.patch(`/api/applications/${appId}`, {
        data: { stageId: "applied", notes: "Updated via API functional test" },
      });
      expect(moveRes.status()).toBe(200);
      const moved = (await moveRes.json()).application;
      expect(moved.stageId).toBe("applied");
      expect(moved.appliedAt).not.toBeNull();
      expect(moved.notes).toBe("Updated via API functional test");

      // Add, complete, and delete an interview
      const addInt = await request.post(`/api/applications/${appId}/interviews`, {
        data: {
          title: "Technical Screen",
          scheduledAt: new Date(Date.now() + 86400_000).toISOString(),
          durationMinutes: 45,
          format: "video",
          interviewer: "Alex Rivera",
        },
      });
      expect(addInt.status()).toBe(201);
      const interviewId = (await addInt.json()).interview.id;

      const patchInt = await request.patch(`/api/applications/${appId}/interviews`, {
        data: { interviewId, status: "completed" },
      });
      expect(patchInt.status()).toBe(200);
      expect((await patchInt.json()).interview.status).toBe("completed");

      const delInt = await request.delete(
        `/api/applications/${appId}/interviews?interviewId=${interviewId}`
      );
      expect(delInt.status()).toBe(200);

      // Add and delete a contact
      const addContact = await request.post(`/api/applications/${appId}/contacts`, {
        data: { name: "Sam Recruiter", role: "Tech Recruiter", email: "sam@example.com" },
      });
      expect(addContact.status()).toBe(201);
      const contactId = (await addContact.json()).contact.id;

      const delContact = await request.delete(
        `/api/applications/${appId}/contacts?contactId=${contactId}`
      );
      expect(delContact.status()).toBe(200);

      // Add a manual timeline note
      const addNote = await request.post(`/api/applications/${appId}/activities`, {
        data: { message: "Sent follow-up thank you email" },
      });
      expect(addNote.status()).toBe(201);

      // Verify timeline recorded created + stage_change + interview + note
      const ws = await (await request.get("/api/workspace")).json();
      const found = ws.applications.find((a: { id: number }) => a.id === appId);
      expect(found).toBeTruthy();
      expect(found.activities.length).toBeGreaterThanOrEqual(4);
    } finally {
      if (appId) {
        const del = await request.delete(`/api/applications/${appId}`);
        expect(del.status()).toBe(200);
      }
    }
  });

  test("TC-19/20/21/22: custom pipeline stage CRUD & 409 guard for non-empty stage", async ({
    request,
  }) => {
    const stageName = `E2E-Stage-${Date.now()}`;
    let stageId: string | null = null;
    let appId: number | null = null;

    try {
      // Create stage
      const createStage = await request.post("/api/stages", {
        data: { name: stageName, color: "#0ea5e9", isTerminal: false },
      });
      expect(createStage.status()).toBe(201);
      stageId = (await createStage.json()).stage.id;

      // Rename stage
      const patchStage = await request.patch("/api/stages", {
        data: { id: stageId, name: `${stageName}-Renamed` },
      });
      expect(patchStage.status()).toBe(200);
      expect((await patchStage.json()).stage.name).toBe(`${stageName}-Renamed`);

      // Add an application into this stage and confirm delete returns 409
      const appRes = await request.post("/api/applications", {
        data: { company: `StageGuard-${Date.now()}`, role: "Engineer", stageId },
      });
      expect(appRes.status()).toBe(201);
      appId = (await appRes.json()).application.id;

      const blockedDelete = await request.delete(`/api/stages?id=${stageId}`);
      expect(blockedDelete.status()).toBe(409);

      // Remove application, then stage deletion succeeds
      await request.delete(`/api/applications/${appId}`);
      appId = null;

      const okDelete = await request.delete(`/api/stages?id=${stageId}`);
      expect(okDelete.status()).toBe(200);
      stageId = null;
    } finally {
      if (appId) await request.delete(`/api/applications/${appId}`);
      if (stageId) await request.delete(`/api/stages?id=${stageId}`);
    }
  });

  test("TC-36/37: bulk CSV import handles unknown stage fallback cleanly", async ({ request }) => {
    const tag = `BulkE2E-${Date.now()}`;
    const importedIds: number[] = [];

    try {
      const importRes = await request.post("/api/applications", {
        data: {
          items: [
            {
              company: `${tag}-Co1`,
              role: "Frontend Engineer",
              stageId: "non-existent-stage-xyz",
              workMode: "remote",
              priority: "medium",
            },
          ],
        },
      });
      expect(importRes.status()).toBe(201);
      expect((await importRes.json()).importedCount).toBe(1);

      const ws = await (await request.get("/api/workspace")).json();
      const created = ws.applications.find((a: { company: string }) => a.company === `${tag}-Co1`);
      expect(created).toBeTruthy();
      expect(created.stageId).toBe(ws.stages[0].id);
      importedIds.push(created.id);
    } finally {
      for (const id of importedIds) {
        await request.delete(`/api/applications/${id}`);
      }
    }
  });
});
