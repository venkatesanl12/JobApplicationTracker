import { describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getWorkspace } from "@/app/api/workspace/route";
import type { ApplicationDTO, StageDTO } from "@/lib/types";

describe("Workspace & Health — Functional Integration", () => {
  it("GET /api/health confirms live PostgreSQL connectivity", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, dbConfigured: true });
  });

  it("GET /api/workspace returns stages ordered by position and non-archived applications with nested relations", async () => {
    const res = await getWorkspace();
    expect(res.status).toBe(200);

    const body = (await res.json()) as { stages: StageDTO[]; applications: ApplicationDTO[] };
    expect(body.stages.length).toBeGreaterThan(0);

    // Stages are strictly non-decreasing by position
    for (let i = 1; i < body.stages.length; i++) {
      expect(body.stages[i].position).toBeGreaterThanOrEqual(body.stages[i - 1].position);
    }

    // All returned applications are non-archived and carry relation arrays
    for (const app of body.applications) {
      expect(app.archived).toBe(false);
      expect(Array.isArray(app.tags)).toBe(true);
      expect(Array.isArray(app.contacts)).toBe(true);
      expect(Array.isArray(app.interviews)).toBe(true);
      expect(Array.isArray(app.activities)).toBe(true);
    }
  });
});
