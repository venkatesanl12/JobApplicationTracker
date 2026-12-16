import { describe, expect, it } from "vitest";
import { applicationsToCsv, parseApplicationsCsv } from "@/lib/csv";
import type { ApplicationDTO } from "@/lib/types";

function makeApp(overrides: Partial<ApplicationDTO> = {}): ApplicationDTO {
  return {
    id: 1,
    company: "Vercel",
    role: "Senior Full-Stack Engineer",
    stageId: "interview",
    position: 0,
    workMode: "remote",
    location: "San Francisco, CA",
    salaryMin: 195000,
    salaryMax: 235000,
    salaryCurrency: "USD",
    priority: "high",
    jobUrl: "https://vercel.com/careers",
    source: "Referral",
    resumeVersion: "Fullstack_Platform_v4.pdf",
    coverLetterVersion: "Vercel_Cover.pdf",
    tags: ["Next.js", "DX"],
    description: null,
    notes: 'Discussed "App Router", caching, and DX',
    appliedAt: "2026-12-01T10:00:00.000Z",
    followUpAt: "2026-12-20T10:00:00.000Z",
    archived: false,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-02T10:00:00.000Z",
    contacts: [],
    interviews: [],
    activities: [],
    ...overrides,
  };
}

describe("CSV export & import (TC-35, TC-36, TC-38)", () => {
  it("exports applications with escaped commas, quotes, tags, and YYYY-MM-DD dates", () => {
    const csv = applicationsToCsv([makeApp()]);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("company,role,stageId,workMode");
    expect(lines[1]).toContain('"San Francisco, CA"');
    expect(lines[1]).toContain('"Discussed ""App Router"", caching, and DX"');
    expect(lines[1]).toContain("Next.js; DX");
    expect(lines[1]).toContain("2026-12-01");
    expect(lines[1]).toContain("2026-12-20");
  });

  it("round-trips exported applications back through parseApplicationsCsv", () => {
    const original = makeApp();
    const csv = applicationsToCsv([original]);
    const parsed = parseApplicationsCsv(csv);

    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      company: "Vercel",
      role: "Senior Full-Stack Engineer",
      stageId: "interview",
      workMode: "remote",
      location: "San Francisco, CA",
      salaryMin: 195000,
      salaryMax: 235000,
      salaryCurrency: "USD",
      priority: "high",
      source: "Referral",
      resumeVersion: "Fullstack_Platform_v4.pdf",
      tags: ["Next.js", "DX"],
      notes: 'Discussed "App Router", caching, and DX',
    });
  });

  it("handles CRLF line endings and applies sensible defaults for optional columns", () => {
    const csv = "company,role\r\nAcme Corp,Staff Engineer\r\n";
    const parsed = parseApplicationsCsv(csv);

    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      company: "Acme Corp",
      role: "Staff Engineer",
      stageId: "wishlist",
      workMode: "remote",
      salaryMin: null,
      salaryMax: null,
      salaryCurrency: "USD",
      priority: "medium",
      tags: [],
    });
  });

  it("skips rows missing company or role and returns empty array for empty/malformed CSV", () => {
    expect(parseApplicationsCsv("")).toEqual([]);
    expect(parseApplicationsCsv("company,role")).toEqual([]);
    const malformed = [
      "company,role,salaryMin",
      ",Missing Company,100000",
      "Missing Role,,100000",
      "Valid Co,Backend Engineer,not-a-number",
    ].join("\n");

    const parsed = parseApplicationsCsv(malformed);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].company).toBe("Valid Co");
    expect(parsed[0].salaryMin).toBeNull();
  });
});
