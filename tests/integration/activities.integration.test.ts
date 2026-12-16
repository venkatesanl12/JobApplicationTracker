import { afterEach, describe, expect, it } from "vitest";
import { POST as createActivity } from "@/app/api/applications/[id]/activities/route";
import { PATCH as patchApplication } from "@/app/api/applications/[id]/route";
import { GET as getWorkspace } from "@/app/api/workspace/route";
import type { ApplicationDTO } from "@/lib/types";
import { cleanupTestApplication, createTestApplication, jsonReq, routeParams } from "./helpers";

describe("Activity Timeline & Audit Trail — Functional Integration", () => {
  let appId: number | null = null;

  afterEach(async () => {
    await cleanupTestApplication(appId);
    appId = null;
  });

  it("records note and follow_up activities alongside automatic stage transitions", async () => {
    const app = await createTestApplication({ stageId: "wishlist" });
    appId = app.id;

    // Trigger stage_change activity
    await patchApplication(
      jsonReq(`http://localhost/api/applications/${app.id}`, "PATCH", { stageId: "applied" }),
      routeParams(app.id)
    );

    // Log manual note
    const noteRes = await createActivity(
      jsonReq(`http://localhost/api/applications/${app.id}/activities`, "POST", {
        type: "note",
        message: "Tailored resume for platform team",
      }),
      routeParams(app.id)
    );
    expect(noteRes.status).toBe(201);

    // Log follow_up activity
    const followUpRes = await createActivity(
      jsonReq(`http://localhost/api/applications/${app.id}/activities`, "POST", {
        type: "follow_up",
        message: "Sent 1-week check-in email to recruiter",
      }),
      routeParams(app.id)
    );
    expect(followUpRes.status).toBe(201);

    const ws = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    const stored = ws.applications.find((a) => a.id === app.id);
    const types = stored?.activities.map((a) => a.type) ?? [];

    expect(types).toContain("created");
    expect(types).toContain("stage_change");
    expect(types).toContain("note");
    expect(types).toContain("follow_up");
  });

  it("rejects empty activity messages and invalid types with 400", async () => {
    const app = await createTestApplication();
    appId = app.id;

    const emptyMsg = await createActivity(
      jsonReq(`http://localhost/api/applications/${app.id}/activities`, "POST", { message: "  " }),
      routeParams(app.id)
    );
    expect(emptyMsg.status).toBe(400);

    const badType = await createActivity(
      jsonReq(`http://localhost/api/applications/${app.id}/activities`, "POST", {
        type: "invalid_type",
        message: "Hello",
      }),
      routeParams(app.id)
    );
    expect(badType.status).toBe(400);
  });
});
