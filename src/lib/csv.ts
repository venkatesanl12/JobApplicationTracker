import type { ApplicationDTO } from "./types";

const CSV_HEADERS = [
  "company",
  "role",
  "stageId",
  "workMode",
  "location",
  "salaryMin",
  "salaryMax",
  "salaryCurrency",
  "priority",
  "jobUrl",
  "source",
  "resumeVersion",
  "coverLetterVersion",
  "tags",
  "appliedAt",
  "followUpAt",
  "notes",
] as const;

function escapeCsvCell(value: unknown): string {
  if (value == null) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function applicationsToCsv(apps: ApplicationDTO[]): string {
  const rows = [CSV_HEADERS.join(",")];
  for (const app of apps) {
    const line = [
      app.company,
      app.role,
      app.stageId,
      app.workMode,
      app.location ?? "",
      app.salaryMin ?? "",
      app.salaryMax ?? "",
      app.salaryCurrency,
      app.priority,
      app.jobUrl ?? "",
      app.source ?? "",
      app.resumeVersion ?? "",
      app.coverLetterVersion ?? "",
      (app.tags ?? []).join("; "),
      app.appliedAt ? app.appliedAt.slice(0, 10) : "",
      app.followUpAt ? app.followUpAt.slice(0, 10) : "",
      app.notes ?? "",
    ].map(escapeCsvCell);
    rows.push(line.join(","));
  }
  return rows.join("\n");
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

export interface ParsedCsvApplication {
  company: string;
  role: string;
  stageId?: string;
  workMode?: string;
  location?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string;
  priority?: string;
  jobUrl?: string | null;
  source?: string | null;
  resumeVersion?: string | null;
  coverLetterVersion?: string | null;
  tags?: string[];
  appliedAt?: string | null;
  followUpAt?: string | null;
  notes?: string | null;
}

export function parseApplicationsCsv(csvText: string): ParsedCsvApplication[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name.toLowerCase());

  const items: ParsedCsvApplication[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const get = (name: string) => {
      const colIndex = idx(name);
      return colIndex >= 0 ? cols[colIndex] ?? "" : "";
    };

    const company = get("company");
    const role = get("role");
    if (!company || !role) continue;

    const minRaw = Number(get("salaryMin"));
    const maxRaw = Number(get("salaryMax"));
    const tagsRaw = get("tags");

    items.push({
      company,
      role,
      stageId: get("stageId") || "wishlist",
      workMode: get("workMode") || "remote",
      location: get("location") || null,
      salaryMin: Number.isFinite(minRaw) && minRaw > 0 ? minRaw : null,
      salaryMax: Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : null,
      salaryCurrency: get("salaryCurrency") || "USD",
      priority: get("priority") || "medium",
      jobUrl: get("jobUrl") || null,
      source: get("source") || null,
      resumeVersion: get("resumeVersion") || null,
      coverLetterVersion: get("coverLetterVersion") || null,
      tags: tagsRaw
        ? tagsRaw
            .split(/[;,]/)
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
      appliedAt: get("appliedAt") || null,
      followUpAt: get("followUpAt") || null,
      notes: get("notes") || null,
    });
  }
  return items;
}
