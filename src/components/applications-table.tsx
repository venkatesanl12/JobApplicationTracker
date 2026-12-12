"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpDown, Calendar, ExternalLink } from "lucide-react";
import type { ApplicationDTO, StageDTO } from "@/lib/types";
import { cn, formatRelativeDate, formatSalaryRange, isOverdue } from "@/lib/utils";
import { Badge } from "./ui/badge";

interface ApplicationsTableProps {
  stages: StageDTO[];
  applications: ApplicationDTO[];
  onSelectApplication: (app: ApplicationDTO) => void;
  onMoveStage: (applicationId: number, targetStageId: string) => Promise<void>;
}

type SortField = "company" | "role" | "stage" | "priority" | "salary" | "appliedAt" | "followUpAt";

const PRIORITY_RANK: Record<string, number> = { high: 3, medium: 2, low: 1 };

export function ApplicationsTable({
  stages,
  applications,
  onSelectApplication,
  onMoveStage,
}: ApplicationsTableProps) {
  const [sortField, setSortField] = useState<SortField>("appliedAt");
  const [sortAsc, setSortAsc] = useState(false);

  const stageMap = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);

  const sorted = useMemo(() => {
    const copy = [...applications];
    copy.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "company":
          cmp = a.company.localeCompare(b.company);
          break;
        case "role":
          cmp = a.role.localeCompare(b.role);
          break;
        case "stage":
          cmp = (stageMap.get(a.stageId)?.position ?? 0) - (stageMap.get(b.stageId)?.position ?? 0);
          break;
        case "priority":
          cmp = (PRIORITY_RANK[a.priority] ?? 0) - (PRIORITY_RANK[b.priority] ?? 0);
          break;
        case "salary":
          cmp = (a.salaryMax ?? a.salaryMin ?? 0) - (b.salaryMax ?? b.salaryMin ?? 0);
          break;
        case "appliedAt":
          cmp =
            new Date(a.appliedAt ?? a.createdAt).getTime() -
            new Date(b.appliedAt ?? b.createdAt).getTime();
          break;
        case "followUpAt":
          cmp =
            (a.followUpAt ? new Date(a.followUpAt).getTime() : Number.MAX_SAFE_INTEGER) -
            (b.followUpAt ? new Date(b.followUpAt).getTime() : Number.MAX_SAFE_INTEGER);
          break;
      }
      return sortAsc ? cmp : -cmp;
    });
    return copy;
  }, [applications, sortField, sortAsc, stageMap]);

  function toggleSort(field: SortField) {
    if (sortField === field) setSortAsc(!sortAsc);
    else {
      setSortField(field);
      setSortAsc(field === "company" || field === "role");
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
              {(
                [
                  ["company", "Company"],
                  ["role", "Role"],
                  ["stage", "Status"],
                  ["priority", "Priority"],
                  ["salary", "Compensation"],
                  ["appliedAt", "Applied"],
                  ["followUpAt", "Follow-up"],
                ] as [SortField, string][]
              ).map(([field, label]) => (
                <th key={field} className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort(field)}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                  >
                    {label}
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
              ))}
              <th className="px-4 py-3">Resume</th>
              <th className="px-4 py-3 text-right">Rounds</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {sorted.map((app) => {
              const stage = stageMap.get(app.stageId);
              const salary = formatSalaryRange(app.salaryMin, app.salaryMax, app.salaryCurrency);
              const overdue = isOverdue(app.followUpAt);
              return (
                <tr
                  key={app.id}
                  onClick={() => onSelectApplication(app)}
                  className="transition-colors hover:bg-muted/35 cursor-pointer"
                >
                  <td className="px-4 py-3 font-medium text-foreground">
                    <div className="flex items-center gap-2">
                      <span>{app.company}</span>
                      {app.jobUrl && (
                        <a
                          href={app.jobUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-muted-foreground hover:text-primary"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">{app.role}</div>
                    <div className="text-xs text-muted-foreground capitalize">
                      {app.workMode}
                      {app.location ? ` · ${app.location}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: stage?.color ?? "#64748b" }}
                      />
                      <select
                        value={app.stageId}
                        onChange={(e) => void onMoveStage(app.id, e.target.value)}
                        className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground cursor-pointer"
                      >
                        {stages.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        app.priority === "high"
                          ? "danger"
                          : app.priority === "medium"
                          ? "warning"
                          : "outline"
                      }
                      className="capitalize"
                    >
                      {app.priority}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{salary ?? "—"}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatRelativeDate(app.appliedAt ?? app.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className={cn(overdue ? "font-medium text-rose-400" : "text-muted-foreground")}>
                      {formatRelativeDate(app.followUpAt)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {app.resumeVersion || "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                    {app.interviews.length > 0 ? (
                      <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                        <Calendar className="h-3.5 w-3.5" />
                        {app.interviews.length}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No applications match your current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
