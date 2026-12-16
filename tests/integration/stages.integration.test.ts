import { afterEach, describe, expect, it } from "vitest";
import {
  DELETE as deleteStage,
  GET as getStages,
  PATCH as patchStage,
  POST as createStage,
} from "@/app/api/stages/route";
import { cleanupTestApplication, createTestApplication, jsonReq } from "./helpers";

describe("Pipeline Stages & Columns — Functional Integration", () => {
  const createdStageIds: string[] = [];
  const createdAppIds: number[] = [];

  afterEach(async () => {
    while (createdAppIds.length > 0) {
      await cleanupTestApplication(createdAppIds.pop() ?? null);
    }
    while (createdStageIds.length > 0) {
      const sid = createdStageIds.pop();
      if (sid) {
        await deleteStage(new Request(`http://localhost/api/stages?id=${sid}`, { method: "DELETE" }));
      }
    }
  });

  it("creates, updates, enforces 409 non-empty deletion guard, and deletes a custom stage", async () => {
    const before = (await (await getStages()).json()).stages as { position: number }[];
    const maxPosBefore = before.reduce((m, s) => Math.max(m, s.position), -1);

    // Create custom stage
    const createRes = await createStage(
      jsonReq("http://localhost/api/stages", "POST", {
        name: "Take-Home Assignment",
        color: "#0ea5e9",
        isTerminal: false,
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()).stage;
    createdStageIds.push(created.id);
    expect(created.position).toBe(maxPosBefore + 1);
    expect(created.id).toMatch(/^take-home-assignment-/);

    // Update name, color, and terminal flag
    const patchRes = await patchStage(
      jsonReq("http://localhost/api/stages", "PATCH", {
        id: created.id,
        name: "Coding Challenge",
        color: "#14b8a6",
        isTerminal: true,
      })
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()).stage;
    expect(patched.name).toBe("Coding Challenge");
    expect(patched.color).toBe("#14b8a6");
    expect(patched.isTerminal).toBe(true);

    // Place an application in the stage -> delete must return 409 Conflict
    const app = await createTestApplication({ stageId: created.id });
    createdAppIds.push(app.id);

    const blockedDelete = await deleteStage(
      new Request(`http://localhost/api/stages?id=${created.id}`, { method: "DELETE" })
    );
    expect(blockedDelete.status).toBe(409);

    // Remove the application -> delete now succeeds
    await cleanupTestApplication(app.id);
    createdAppIds.pop();

    const okDelete = await deleteStage(
      new Request(`http://localhost/api/stages?id=${created.id}`, { method: "DELETE" })
    );
    expect(okDelete.status).toBe(200);
    createdStageIds.pop();
  });

  it("validates hex color, missing id, and non-existent stage updates", async () => {
    const badColor = await createStage(
      jsonReq("http://localhost/api/stages", "POST", { name: "Bad", color: "blue" })
    );
    expect(badColor.status).toBe(400);

    const missingPatch = await patchStage(
      jsonReq("http://localhost/api/stages", "PATCH", {
        id: "does-not-exist-stage",
        name: "Nope",
      })
    );
    expect(missingPatch.status).toBe(404);

    const missingIdDelete = await deleteStage(
      new Request("http://localhost/api/stages", { method: "DELETE" })
    );
    expect(missingIdDelete.status).toBe(400);
  });
});
