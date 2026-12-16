import { expect, test } from "@playwright/test";
import { applicationsToCsv, parseApplicationsCsv } from "../../src/lib/csv";
import type { ApplicationDTO, StageDTO } from "../../src/lib/types";
import { cleanupTestApplication } from "./helpers";

test.describe("CSV Bulk Import & Round-Trip — Functional Integration", () => {
  const importedIds: number[] = [];

  test.afterEach(async ({ request }) => {
    while (importedIds.length > 0) {
      await cleanupTestApplication(request, importedIds.pop() ?? null);
    }
  });

  test("parses CSV, bulk-imports into Postgres with unknown-stage fallback, and round-trips to CSV", async ({
    request,
  }) => {
    const tag = `CsvInt-${Date.now()}`;
    const rawCsv = [
      "company,role,stageId,workMode,location,salaryMin,salaryMax,priority,source,resumeVersion,tags,notes",
      `${tag}-Alpha,Staff Engineer,applied,remote,"Austin, TX",190000,230000,high,LinkedIn,Staff_v2.pdf,"Cloud; Go","Strong team fit"`,
      `${tag}-Beta,Frontend Lead,unknown_stage_999,hybrid,Seattle,170000,205000,medium,Referral,UI_v3.pdf,React,Fallback stage test`,
    ].join("\n");

    const parsedItems = parseApplicationsCsv(rawCsv);
    expect(parsedItems).toHaveLength(2);

    const importRes = await request.post("/api/applications", {
      data: { items: parsedItems },
    });
    expect(importRes.status()).toBe(201);
    expect((await importRes.json()).importedCount).toBe(2);

    const ws = (await (await request.get("/api/workspace")).json()) as {
      stages: StageDTO[];
      applications: ApplicationDTO[];
    };
    const alpha = ws.applications.find((a) => a.company === `${tag}-Alpha`);
    const beta = ws.applications.find((a) => a.company === `${tag}-Beta`);

    expect(alpha).toBeDefined();
    expect(beta).toBeDefined();
    if (alpha) importedIds.push(alpha.id);
    if (beta) importedIds.push(beta.id);

    expect(alpha?.stageId).toBe("applied");
    expect(alpha?.location).toBe("Austin, TX");
    expect(alpha?.tags).toEqual(["Cloud", "Go"]);
    expect(alpha?.activities.some((a) => a.message.includes("Imported Staff Engineer"))).toBe(
      true
    );
    expect(beta?.stageId).toBe(ws.stages[0].id);

    const exported = applicationsToCsv([alpha!, beta!]);
    expect(exported).toContain(`${tag}-Alpha`);
    expect(exported).toContain('"Austin, TX"');
    expect(exported).toContain(`${tag}-Beta`);
  });

  test("rejects empty bulk import arrays with 400", async ({ request }) => {
    const res = await request.post("/api/applications", {
      data: { items: [] },
    });
    expect(res.status()).toBe(400);
  });
});
