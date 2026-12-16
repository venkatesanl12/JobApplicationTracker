import { expect, test } from "@playwright/test";
import type { ApplicationDTO, StageDTO } from "../../src/lib/types";

test.describe("Workspace & Health — Functional Integration", () => {
  test("GET /api/health confirms live PostgreSQL connectivity", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ ok: true, dbConfigured: true });
  });

  test("GET /api/workspace returns stages ordered by position and non-archived applications with nested relations", async ({
    request,
  }) => {
    const res = await request.get("/api/workspace");
    expect(res.status()).toBe(200);

    const body = (await res.json()) as { stages: StageDTO[]; applications: ApplicationDTO[] };
    expect(body.stages.length).toBeGreaterThan(0);

    for (let i = 1; i < body.stages.length; i++) {
      expect(body.stages[i].position).toBeGreaterThanOrEqual(body.stages[i - 1].position);
    }

    for (const app of body.applications) {
      expect(app.archived).toBe(false);
      expect(Array.isArray(app.tags)).toBe(true);
      expect(Array.isArray(app.contacts)).toBe(true);
      expect(Array.isArray(app.interviews)).toBe(true);
      expect(Array.isArray(app.activities)).toBe(true);
    }
  });
});
