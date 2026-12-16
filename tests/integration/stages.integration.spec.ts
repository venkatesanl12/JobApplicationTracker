import { expect, test } from "@playwright/test";
import { cleanupTestApplication, createTestApplication } from "./helpers";

test.describe("Pipeline Stages & Columns — Functional Integration", () => {
  const createdStageIds: string[] = [];
  const createdAppIds: number[] = [];

  test.afterEach(async ({ request }) => {
    while (createdAppIds.length > 0) {
      await cleanupTestApplication(request, createdAppIds.pop() ?? null);
    }
    while (createdStageIds.length > 0) {
      const sid = createdStageIds.pop();
      if (sid) await request.delete(`/api/stages?id=${sid}`);
    }
  });

  test("creates, updates, enforces 409 non-empty deletion guard, and deletes a custom stage", async ({
    request,
  }) => {
    const before = (await (await request.get("/api/stages")).json()).stages as {
      position: number;
    }[];
    const maxPosBefore = before.reduce((m, s) => Math.max(m, s.position), -1);

    const createRes = await request.post("/api/stages", {
      data: { name: "Take-Home Assignment", color: "#0ea5e9", isTerminal: false },
    });
    expect(createRes.status()).toBe(201);
    const created = (await createRes.json()).stage;
    createdStageIds.push(created.id);
    expect(created.position).toBe(maxPosBefore + 1);
    expect(created.id).toMatch(/^take-home-assignment-/);

    const patchRes = await request.patch("/api/stages", {
      data: { id: created.id, name: "Coding Challenge", color: "#14b8a6", isTerminal: true },
    });
    expect(patchRes.status()).toBe(200);
    const patched = (await patchRes.json()).stage;
    expect(patched.name).toBe("Coding Challenge");
    expect(patched.color).toBe("#14b8a6");
    expect(patched.isTerminal).toBe(true);

    const app = await createTestApplication(request, { stageId: created.id });
    createdAppIds.push(app.id);

    const blockedDelete = await request.delete(`/api/stages?id=${created.id}`);
    expect(blockedDelete.status()).toBe(409);

    await cleanupTestApplication(request, app.id);
    createdAppIds.pop();

    const okDelete = await request.delete(`/api/stages?id=${created.id}`);
    expect(okDelete.status()).toBe(200);
    createdStageIds.pop();
  });

  test("validates hex color, missing id, and non-existent stage updates", async ({ request }) => {
    const badColor = await request.post("/api/stages", {
      data: { name: "Bad", color: "blue" },
    });
    expect(badColor.status()).toBe(400);

    const missingPatch = await request.patch("/api/stages", {
      data: { id: "does-not-exist-stage", name: "Nope" },
    });
    expect(missingPatch.status()).toBe(404);

    const missingIdDelete = await request.delete("/api/stages");
    expect(missingIdDelete.status()).toBe(400);
  });
});
