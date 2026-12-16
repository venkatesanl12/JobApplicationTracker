import { describe, expect, it } from "vitest";
import { matchesDrillDown } from "@/components/analytics-drill-down-view";
import {
  UNKNOWN_SOURCE_LABEL,
  UNSPECIFIED_RESUME_LABEL,
  type ApplicationDTO,
} from "@/lib/types";

function makeApp(overrides: Partial<ApplicationDTO> = {}): ApplicationDTO {
  return {
    id: 1,
    company: "Stripe",
    role: "Staff Product Engineer",
    stageId: "screening",
    position: 0,
    workMode: "hybrid",
    location: "San Francisco, CA",
    salaryMin: 210000,
    salaryMax: 255000,
    salaryCurrency: "USD",
    priority: "high",
    jobUrl: null,
    source: "LinkedIn",
    resumeVersion: "Fullstack_Platform_v4.pdf",
    coverLetterVersion: null,
    tags: [],
    description: null,
    notes: null,
    appliedAt: "2026-12-05T00:00:00.000Z",
    followUpAt: null,
    archived: false,
    createdAt: "2026-12-05T00:00:00.000Z",
    updatedAt: "2026-12-05T00:00:00.000Z",
    contacts: [],
    interviews: [],
    activities: [],
    ...overrides,
  };
}

describe("Analytics drill-down matching (TC-23, TC-25, TC-26, TC-27)", () => {
  it("matches by pipeline stage", () => {
    const app = makeApp({ stageId: "interview" });
    expect(matchesDrillDown(app, { kind: "stage", value: "interview", label: "Technical" })).toBe(true);
    expect(matchesDrillDown(app, { kind: "stage", value: "applied", label: "Applied" })).toBe(false);
  });

  it("matches by work mode", () => {
    const app = makeApp({ workMode: "remote" });
    expect(matchesDrillDown(app, { kind: "workMode", value: "remote", label: "Remote" })).toBe(true);
    expect(matchesDrillDown(app, { kind: "workMode", value: "onsite", label: "On-site" })).toBe(false);
  });

  it("matches by source and falls back to Direct / Other when blank", () => {
    const sourced = makeApp({ source: "Referral" });
    const unsourced = makeApp({ source: "   " });

    expect(matchesDrillDown(sourced, { kind: "source", value: "Referral", label: "Referral" })).toBe(true);
    expect(
      matchesDrillDown(unsourced, {
        kind: "source",
        value: UNKNOWN_SOURCE_LABEL,
        label: UNKNOWN_SOURCE_LABEL,
      })
    ).toBe(true);
  });

  it("matches by resume version and falls back to Unspecified when null or blank", () => {
    const withResume = makeApp({ resumeVersion: "AI_Frontend_v5.pdf" });
    const withoutResume = makeApp({ resumeVersion: null });

    expect(
      matchesDrillDown(withResume, {
        kind: "resumeVersion",
        value: "AI_Frontend_v5.pdf",
        label: "AI_Frontend_v5.pdf",
      })
    ).toBe(true);
    expect(
      matchesDrillDown(withoutResume, {
        kind: "resumeVersion",
        value: UNSPECIFIED_RESUME_LABEL,
        label: UNSPECIFIED_RESUME_LABEL,
      })
    ).toBe(true);
  });
});
