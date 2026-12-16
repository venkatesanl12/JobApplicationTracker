import { describe, expect, it } from "vitest";
import { formatRelativeDate, formatSalaryRange, isOverdue } from "@/lib/utils";

describe("Utility formatting & date helpers (TC-42)", () => {
  it("formats salary ranges for min+max, min-only, max-only, and null", () => {
    expect(formatSalaryRange(null, null)).toBeNull();
    expect(formatSalaryRange(180000, 220000)).toBe("$180K – $220K");
    expect(formatSalaryRange(150000, null)).toBe("$150K+");
    expect(formatSalaryRange(null, 200000)).toBe("Up to $200K");
    expect(formatSalaryRange(90000, 110000, "EUR")).toContain("90K");
  });

  it("identifies overdue follow-up dates accurately", () => {
    const past = new Date(Date.now() - 86400_000).toISOString();
    const future = new Date(Date.now() + 86400_000).toISOString();

    expect(isOverdue(past)).toBe(true);
    expect(isOverdue(future)).toBe(false);
    expect(isOverdue(null)).toBe(false);
    expect(isOverdue("invalid-date")).toBe(false);
  });

  it("formats relative dates for today, tomorrow, yesterday, near offsets, and invalid values", () => {
    const now = Date.now();
    expect(formatRelativeDate(null)).toBe("—");
    expect(formatRelativeDate("not-a-date")).toBe("—");
    expect(formatRelativeDate(new Date(now).toISOString())).toBe("Today");
    expect(formatRelativeDate(new Date(now + 86400_000).toISOString())).toBe("Tomorrow");
    expect(formatRelativeDate(new Date(now - 86400_000).toISOString())).toBe("Yesterday");
    expect(formatRelativeDate(new Date(now + 4 * 86400_000).toISOString())).toBe("In 4d");
    expect(formatRelativeDate(new Date(now - 5 * 86400_000).toISOString())).toBe("5d ago");
  });
});
