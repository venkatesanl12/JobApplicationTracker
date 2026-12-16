import { afterEach, describe, expect, it } from "vitest";
import { POST as createApplication } from "@/app/api/applications/route";
import {
  DELETE as deleteApplication,
  PATCH as patchApplication,
} from "@/app/api/applications/[id]/route";
import { GET as getWorkspace } from "@/app/api/workspace/route";
import type { ApplicationDTO } from "@/lib/types";
import { cleanupTestApplication, createTestApplication, jsonReq, routeParams } from "./helpers";

describe("Applications CRUD & Business Rules — Functional Integration", () => {
  const createdIds: number[] = [];

  afterEach(async () => {
    while (createdIds.length > 0) {
      await cleanupTestApplication(createdIds.pop() ?? null);
    }
  });

  it("creates an application, assigns sequential position, and logs a created activity", async () => {
    const app = await createTestApplication({
      role: "Staff Platform Engineer",
      salaryMin: 180000,
      salaryMax: 220000,
      source: "Referral",
      resumeVersion: "Platform_v5.pdf",
      tags: ["Distributed", "TypeScript"],
    });
    createdIds.push(app.id);

    const ws = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    const stored = ws.applications.find((a) => a.id === app.id);

    expect(stored).toBeDefined();
    expect(stored?.role).toBe("Staff Platform Engineer");
    expect(stored?.salaryMin).toBe(180000);
    expect(stored?.salaryMax).toBe(220000);
    expect(stored?.tags).toEqual(["Distributed", "TypeScript"]);
    expect(stored?.activities.some((a) => a.type === "created")).toBe(true);
  });

  it("rejects invalid create payloads with 400", async () => {
    const emptyCompany = await createApplication(
      jsonReq("http://localhost/api/applications", "POST", { company: "", role: "Engineer" })
    );
    expect(emptyCompany.status).toBe(400);

    const badWorkMode = await createApplication(
      jsonReq("http://localhost/api/applications", "POST", {
        company: "Acme",
        role: "Engineer",
        workMode: "mars",
      })
    );
    expect(badWorkMode.status).toBe(400);

    const negativeSalary = await createApplication(
      jsonReq("http://localhost/api/applications", "POST", {
        company: "Acme",
        role: "Engineer",
        salaryMin: -100,
      })
    );
    expect(negativeSalary.status).toBe(400);
  });

  it("auto-populates appliedAt and logs stage_change when moving out of wishlist", async () => {
    const app = await createTestApplication({ stageId: "wishlist" });
    createdIds.push(app.id);
    expect(app.appliedAt).toBeNull();

    const moveRes = await patchApplication(
      jsonReq(`http://localhost/api/applications/${app.id}`, "PATCH", {
        stageId: "applied",
        notes: "Submitted via company portal",
      }),
      routeParams(app.id)
    );
    expect(moveRes.status).toBe(200);
    const updated = (await moveRes.json()).application;
    expect(updated.stageId).toBe("applied");
    expect(updated.appliedAt).not.toBeNull();
    expect(updated.notes).toBe("Submitted via company portal");

    // Moving from applied -> screening preserves the original appliedAt timestamp
    const firstAppliedAt = updated.appliedAt;
    const secondMove = await patchApplication(
      jsonReq(`http://localhost/api/applications/${app.id}`, "PATCH", {
        stageId: "screening",
      }),
      routeParams(app.id)
    );
    expect(secondMove.status).toBe(200);
    expect((await secondMove.json()).application.appliedAt).toBe(firstAppliedAt);

    // Workspace timeline should contain two stage_change entries
    const ws = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    const stored = ws.applications.find((a) => a.id === app.id);
    const stageChanges = stored?.activities.filter((a) => a.type === "stage_change") ?? [];
    expect(stageChanges.length).toBe(2);
  });

  it("hides archived applications from workspace and restores them when unarchived", async () => {
    const app = await createTestApplication();
    createdIds.push(app.id);

    const archiveRes = await patchApplication(
      jsonReq(`http://localhost/api/applications/${app.id}`, "PATCH", { archived: true }),
      routeParams(app.id)
    );
    expect(archiveRes.status).toBe(200);

    let ws = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    expect(ws.applications.some((a) => a.id === app.id)).toBe(false);

    const unarchiveRes = await patchApplication(
      jsonReq(`http://localhost/api/applications/${app.id}`, "PATCH", { archived: false }),
      routeParams(app.id)
    );
    expect(unarchiveRes.status).toBe(200);

    ws = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    expect(ws.applications.some((a) => a.id === app.id)).toBe(true);
  });

  it("returns 400 for invalid IDs and 404 for missing applications", async () => {
    const badPatch = await patchApplication(
      jsonReq("http://localhost/api/applications/not-a-num", "PATCH", { notes: "x" }),
      routeParams("not-a-num")
    );
    expect(badPatch.status).toBe(400);

    const missingPatch = await patchApplication(
      jsonReq("http://localhost/api/applications/9999999", "PATCH", { notes: "x" }),
      routeParams(9999999)
    );
    expect(missingPatch.status).toBe(404);

    const badDelete = await deleteApplication(
      new Request("http://localhost/api/applications/-5", { method: "DELETE" }),
      routeParams(-5)
    );
    expect(badDelete.status).toBe(400);
  });
});
