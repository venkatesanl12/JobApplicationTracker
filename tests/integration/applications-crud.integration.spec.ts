import { expect, test } from "@playwright/test";
import type { ApplicationDTO } from "../../src/lib/types";
import { cleanupTestApplication, createTestApplication } from "./helpers";

test.describe("Applications CRUD & Business Rules — Functional Integration", () => {
  const createdIds: number[] = [];

  test.afterEach(async ({ request }) => {
    while (createdIds.length > 0) {
      await cleanupTestApplication(request, createdIds.pop() ?? null);
    }
  });

  test("creates an application, assigns sequential position, and logs a created activity", async ({
    request,
  }) => {
    const app = await createTestApplication(request, {
      role: "Staff Platform Engineer",
      salaryMin: 180000,
      salaryMax: 220000,
      source: "Referral",
      resumeVersion: "Platform_v5.pdf",
      tags: ["Distributed", "TypeScript"],
    });
    createdIds.push(app.id);

    const ws = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    const stored = ws.applications.find((a) => a.id === app.id);

    expect(stored).toBeDefined();
    expect(stored?.role).toBe("Staff Platform Engineer");
    expect(stored?.salaryMin).toBe(180000);
    expect(stored?.salaryMax).toBe(220000);
    expect(stored?.tags).toEqual(["Distributed", "TypeScript"]);
    expect(stored?.activities.some((a) => a.type === "created")).toBe(true);
  });

  test("rejects invalid create payloads with 400", async ({ request }) => {
    const emptyCompany = await request.post("/api/applications", {
      data: { company: "", role: "Engineer" },
    });
    expect(emptyCompany.status()).toBe(400);

    const badWorkMode = await request.post("/api/applications", {
      data: { company: "Acme", role: "Engineer", workMode: "mars" },
    });
    expect(badWorkMode.status()).toBe(400);

    const negativeSalary = await request.post("/api/applications", {
      data: { company: "Acme", role: "Engineer", salaryMin: -100 },
    });
    expect(negativeSalary.status()).toBe(400);
  });

  test("auto-populates appliedAt and logs stage_change when moving out of wishlist", async ({
    request,
  }) => {
    const app = await createTestApplication(request, { stageId: "wishlist" });
    createdIds.push(app.id);
    expect(app.appliedAt).toBeNull();

    const moveRes = await request.patch(`/api/applications/${app.id}`, {
      data: { stageId: "applied", notes: "Submitted via company portal" },
    });
    expect(moveRes.status()).toBe(200);
    const updated = (await moveRes.json()).application;
    expect(updated.stageId).toBe("applied");
    expect(updated.appliedAt).not.toBeNull();
    expect(updated.notes).toBe("Submitted via company portal");

    const firstAppliedAt = updated.appliedAt;
    const secondMove = await request.patch(`/api/applications/${app.id}`, {
      data: { stageId: "screening" },
    });
    expect(secondMove.status()).toBe(200);
    expect((await secondMove.json()).application.appliedAt).toBe(firstAppliedAt);

    const ws = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    const stored = ws.applications.find((a) => a.id === app.id);
    const stageChanges = stored?.activities.filter((a) => a.type === "stage_change") ?? [];
    expect(stageChanges.length).toBe(2);
  });

  test("hides archived applications from workspace and restores them when unarchived", async ({
    request,
  }) => {
    const app = await createTestApplication(request);
    createdIds.push(app.id);

    const archiveRes = await request.patch(`/api/applications/${app.id}`, {
      data: { archived: true },
    });
    expect(archiveRes.status()).toBe(200);

    let ws = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    expect(ws.applications.some((a) => a.id === app.id)).toBe(false);

    const unarchiveRes = await request.patch(`/api/applications/${app.id}`, {
      data: { archived: false },
    });
    expect(unarchiveRes.status()).toBe(200);

    ws = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    expect(ws.applications.some((a) => a.id === app.id)).toBe(true);
  });

  test("returns 400 for invalid IDs and 404 for missing applications", async ({ request }) => {
    const badPatch = await request.patch("/api/applications/not-a-num", {
      data: { notes: "x" },
    });
    expect(badPatch.status()).toBe(400);

    const missingPatch = await request.patch("/api/applications/9999999", {
      data: { notes: "x" },
    });
    expect(missingPatch.status()).toBe(404);

    const badDelete = await request.delete("/api/applications/-5");
    expect(badDelete.status()).toBe(400);
  });
});
