"use client";

import React, { useMemo } from "react";
import { ArrowLeft, BarChart3, BellRing, CalendarClock, CheckCircle2, ChevronRight, Layers } from "lucide-react";
import {
  UNKNOWN_SOURCE_LABEL,
  UNSPECIFIED_RESUME_LABEL,
  type AnalyticsDrillDown,
  type ApplicationDTO,
  type StageDTO,
} from "@/lib/types";
import { isOverdue } from "@/lib/utils";
import { ApplicationsTable } from "./applications-table";
import { Button } from "./ui/button";

const KIND_LABELS: Record<AnalyticsDrillDown["kind"], string> = {
  stage: "Pipeline Stage",
  workMode: "Work Mode",
  source: "Channel / Source",
  resumeVersion: "Resume Version",
};

const KIND_SECTIONS: Record<AnalyticsDrillDown["kind"], string> = {
  stage: "Pipeline Funnel by Stage",
  workMode: "Work Mode Split & Channels",
  source: "Work Mode Split & Channels",
  resumeVersion: "Resume Version Performance",
};

/** Returns the applications that belong to the clicked chart segment. */
export function matchesDrillDown(app: ApplicationDTO, target: AnalyticsDrillDown): boolean {
  switch (target.kind) {
    case "stage":
      return app.stageId === target.value;
    case "workMode":
      return app.workMode === target.value;
    case "source":
      return (app.source?.trim() || UNKNOWN_SOURCE_LABEL) === target.value;
    case "resumeVersion":
      return (app.resumeVersion?.trim() || UNSPECIFIED_RESUME_LABEL) === target.value;
  }
}

interface AnalyticsDrillDownViewProps {
  target: AnalyticsDrillDown;
  stages: StageDTO[];
  applications: ApplicationDTO[];
  onBack: () => void;
  onSelectApplication: (app: ApplicationDTO) => void;
  onMoveStage: (applicationId: number, targetStageId: string) => Promise<void>;
}

export function AnalyticsDrillDownView({
  target,
  stages,
  applications,
  onBack,
  onSelectApplication,
  onMoveStage,
}: AnalyticsDrillDownViewProps) {
  const records = useMemo(
    () => applications.filter((app) => matchesDrillDown(app, target)),
    [applications, target]
  );

  const summary = useMemo(() => {
    const stageMap = new Map(stages.map((s) => [s.id, s]));
    const active = records.filter((a) => !stageMap.get(a.stageId)?.isTerminal).length;
    const upcomingInterviews = records.reduce(
      (sum, a) => sum + a.interviews.filter((i) => i.status === "scheduled").length,
      0
    );
    const offers = records.filter((a) => a.stageId === "offer").length;
    const overdue = records.filter((a) => isOverdue(a.followUpAt)).length;
    return { active, upcomingInterviews, offers, overdue };
  }, [records, stages]);

  const accent = target.color ?? "var(--primary)";

  return (
    <div className="space-y-4">
      {/* Breadcrumb + header */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
        >
          <button
            type="button"
            onClick={onBack}
            className="flex cursor-pointer items-center gap-1 font-medium hover:text-primary hover:underline"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Analytics
          </button>
          <ChevronRight className="h-3.5 w-3.5" />
          <span>{KIND_SECTIONS[target.kind]}</span>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-foreground">{target.label}</span>
        </nav>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span
              className="h-10 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: accent }}
              aria-hidden
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {KIND_LABELS[target.kind]}
              </p>
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                {target.label}
                <span className="ml-2 text-base font-medium text-muted-foreground">
                  · {records.length} application{records.length === 1 ? "" : "s"}
                </span>
              </h2>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Back to Analytics
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: "Active", value: summary.active, icon: Layers, tone: "text-primary" },
            {
              label: "Upcoming Interviews",
              value: summary.upcomingInterviews,
              icon: CalendarClock,
              tone: "text-amber-500",
            },
            { label: "Offers", value: summary.offers, icon: CheckCircle2, tone: "text-emerald-500" },
            {
              label: "Overdue Follow-ups",
              value: summary.overdue,
              icon: BellRing,
              tone: summary.overdue > 0 ? "text-rose-500" : "text-muted-foreground",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-xl border border-border/70 bg-muted/35 px-3 py-2.5"
              >
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{item.label}</span>
                  <Icon className={`h-3.5 w-3.5 ${item.tone}`} />
                </div>
                <p className="mt-1 text-lg font-bold text-foreground">{item.value}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Records */}
      {records.length > 0 ? (
        <>
          <p className="px-1 text-xs text-muted-foreground">
            Click any row to open the full application details.
          </p>
          <ApplicationsTable
            stages={stages}
            applications={records}
            onSelectApplication={onSelectApplication}
            onMoveStage={onMoveStage}
          />
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">No applications here right now</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Records may have moved, or your current search and filters are hiding them.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Back to Analytics
          </Button>
        </div>
      )}
    </div>
  );
}
