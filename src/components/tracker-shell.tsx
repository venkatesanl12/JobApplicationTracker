"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  BarChart3,
  BellRing,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Columns3,
  FileSpreadsheet,
  Info,
  Kanban,
  Moon,
  Plus,
  Search,
  Sun,
  Table2,
  TrendingUp,
} from "lucide-react";
import type { AnalyticsDrillDown, ApplicationDTO, StageDTO } from "@/lib/types";
import { cn, isOverdue } from "@/lib/utils";
import { AboutGuide } from "./about-guide";
import { AddApplicationDialog } from "./add-application-dialog";
import { AnalyticsDashboard } from "./analytics-dashboard";
import { AnalyticsDrillDownView } from "./analytics-drill-down-view";
import { ApplicationDrawer } from "./application-drawer";
import { ApplicationsTable } from "./applications-table";
import { CsvDialog } from "./csv-dialog";
import { KanbanBoard } from "./kanban-board";
import { ManageStagesDialog } from "./manage-stages-dialog";
import { ScheduleView } from "./schedule-view";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Select } from "./ui/select";

interface TrackerShellProps {
  initialStages: StageDTO[];
  initialApplications: ApplicationDTO[];
}

export function TrackerShell({
  initialStages,
  initialApplications,
}: TrackerShellProps) {
  const [stages, setStages] = useState<StageDTO[]>(initialStages);
  const [applications, setApplications] = useState<ApplicationDTO[]>(initialApplications);
  const [activeTab, setActiveTab] = useState<"kanban" | "analytics" | "table" | "schedule" | "about">("about");

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [workModeFilter, setWorkModeFilter] = useState("all");
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [selectedAppId, setSelectedAppId] = useState<number | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addInitialStage, setAddInitialStage] = useState<string>(initialStages[0]?.id ?? "wishlist");
  const [stagesDialogOpen, setStagesDialogOpen] = useState(false);
  const [csvDialogOpen, setCsvDialogOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [drillDown, setDrillDown] = useState<AnalyticsDrillDown | null>(null);

  const refreshWorkspace = useCallback(async () => {
    const res = await fetch("/api/workspace", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setStages(data.stages);
      setApplications(data.applications);
    }
  }, []);

  const selectedApplication = useMemo(
    () => applications.find((a) => a.id === selectedAppId) ?? null,
    [applications, selectedAppId]
  );

  const filteredApplications = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (stageFilter !== "all" && app.stageId !== stageFilter) return false;
      if (priorityFilter !== "all" && app.priority !== priorityFilter) return false;
      if (workModeFilter !== "all" && app.workMode !== workModeFilter) return false;
      if (overdueOnly && !isOverdue(app.followUpAt)) return false;
      if (!q) return true;
      const haystack = [
        app.company,
        app.role,
        app.location ?? "",
        app.resumeVersion ?? "",
        app.notes ?? "",
        ...(app.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [applications, search, stageFilter, priorityFilter, workModeFilter, overdueOnly]);

  const kpis = useMemo(() => {
    const total = applications.length;
    const submitted = applications.filter((a) => a.stageId !== "wishlist").length;
    const responded = applications.filter(
      (a) =>
        a.stageId === "screening" ||
        a.stageId === "interview" ||
        a.stageId === "offer" ||
        a.interviews.length > 0
    ).length;
    const active = applications.filter(
      (a) => a.stageId !== "rejected" && a.stageId !== "offer"
    ).length;
    const offers = applications.filter((a) => a.stageId === "offer").length;
    const scheduledRounds = applications.reduce(
      (sum, a) => sum + a.interviews.filter((i) => i.status === "scheduled").length,
      0
    );
    const overdueFollowUps = applications.filter((a) => isOverdue(a.followUpAt)).length;
    const responseRate = submitted > 0 ? Math.round((responded / submitted) * 100) : 0;

    return {
      total,
      active,
      responseRate,
      scheduledRounds,
      offers,
      overdueFollowUps,
    };
  }, [applications]);

  async function handleMoveStage(
    applicationId: number,
    targetStageId: string,
    targetPosition?: number
  ) {
    // Optimistic update for snappy Kanban drag-and-drop
    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              stageId: targetStageId,
              position: targetPosition ?? a.position,
            }
          : a
      )
    );

    const res = await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stageId: targetStageId,
        ...(targetPosition !== undefined ? { position: targetPosition } : {}),
      }),
    });

    if (res.ok) {
      await refreshWorkspace();
    } else {
      await refreshWorkspace();
    }
  }

  async function handleUpdateInterviewStatus(
    applicationId: number,
    interviewId: number,
    status: "scheduled" | "completed" | "cancelled"
  ) {
    await fetch(`/api/applications/${applicationId}/interviews`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interviewId, status }),
    });
    await refreshWorkspace();
  }

  async function handleSnoozeFollowUp(applicationId: number, nextDateIso: string | null) {
    await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followUpAt: nextDateIso }),
    });
    await refreshWorkspace();
  }

  function toggleTheme() {
    const html = document.documentElement;
    if (isDark) {
      html.classList.remove("dark");
      setIsDark(false);
    } else {
      html.classList.add("dark");
      setIsDark(true);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight">CareerFlow</h1>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  Live Postgres
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Job Search Pipeline, Kanban Status & Interview Command Center
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStagesDialogOpen(true)}
            >
              <Columns3 className="h-4 w-4" />
              Columns
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCsvDialogOpen(true)}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Import / Export
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setAddInitialStage(stages[0]?.id ?? "wishlist");
                setAddDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Application
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-start">
        {/* Left Pane Navigation */}
        <aside
          aria-label="Job Tracker Views"
          className="w-full shrink-0 lg:sticky lg:top-24 lg:w-64"
        >
          <div className="rounded-2xl border border-border bg-card p-3 shadow-sm">
            <p className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Navigation
            </p>
            <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
              {[
                {
                  id: "about" as const,
                  label: "About Job Tracker",
                  icon: Info,
                  badge: null as number | null,
                },
                {
                  id: "kanban" as const,
                  label: "Kanban",
                  icon: Kanban,
                  badge: filteredApplications.length,
                },
                {
                  id: "analytics" as const,
                  label: "Analytics",
                  icon: BarChart3,
                  badge: null as number | null,
                },
                {
                  id: "table" as const,
                  label: "Table",
                  icon: Table2,
                  badge: filteredApplications.length,
                },
                {
                  id: "schedule" as const,
                  label: "Schedule",
                  icon: CalendarClock,
                  badge: kpis.scheduledRounds > 0 ? kpis.scheduledRounds : null,
                },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      setActiveTab(item.id);
                      setDrillDown(null);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== null && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                          isActive
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-3 hidden border-t border-border pt-3 lg:block">
              <p className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Quick Summary
              </p>
              <div className="space-y-1.5 px-2.5 text-xs text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span>Active Roles</span>
                  <span className="font-semibold text-foreground">{kpis.active}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Pipeline Stages</span>
                  <span className="font-semibold text-foreground">{stages.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Overdue Follow-ups</span>
                  <span
                    className={cn(
                      "font-semibold",
                      kpis.overdueFollowUps > 0 ? "text-rose-500" : "text-foreground"
                    )}
                  >
                    {kpis.overdueFollowUps}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-5">
        {/* KPI Summary Strip */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Tracked</span>
              <Briefcase className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-bold">{kpis.total}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{kpis.active} active in pipeline</p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Response Rate</span>
              <TrendingUp className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 text-2xl font-bold">{kpis.responseRate}%</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Submitted roles progressing</p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Upcoming Interviews</span>
              <CalendarClock className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-bold">{kpis.scheduledRounds}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Scheduled rounds</p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Offers Received</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-400">{kpis.offers}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Ready to review & negotiate</p>
          </div>

          <button
            type="button"
            onClick={() => setOverdueOnly((v) => !v)}
            className={cn(
              "col-span-2 rounded-2xl border p-4 text-left transition-colors sm:col-span-1 cursor-pointer",
              overdueOnly
                ? "border-rose-500 bg-rose-500/10"
                : "border-border bg-card hover:border-rose-500/50"
            )}
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Follow-ups Overdue</span>
              <BellRing
                className={cn(
                  "h-4 w-4",
                  kpis.overdueFollowUps > 0 ? "text-rose-400" : "text-muted-foreground"
                )}
              />
            </div>
            <p
              className={cn(
                "mt-2 text-2xl font-bold",
                kpis.overdueFollowUps > 0 ? "text-rose-400" : "text-foreground"
              )}
            >
              {kpis.overdueFollowUps}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {overdueOnly ? "Filtering overdue (click to clear)" : "Click to filter overdue"}
            </p>
          </button>
        </section>

        {/* Search & Filter Controls */}
        <section className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3.5">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, tags, resume..."
              className="pl-9"
            />
          </div>

          <Select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="w-[155px]"
          >
            <option value="all">All Stages</option>
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>

          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="w-[140px]"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>

          <Select
            value={workModeFilter}
            onChange={(e) => setWorkModeFilter(e.target.value)}
            className="w-[135px]"
          >
            <option value="all">All Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </Select>
        </section>

        {/* Active View */}
        {activeTab === "kanban" && (
          <KanbanBoard
            stages={stages}
            applications={filteredApplications}
            onSelectApplication={(app) => setSelectedAppId(app.id)}
            onQuickAdd={(stageId) => {
              setAddInitialStage(stageId);
              setAddDialogOpen(true);
            }}
            onMoveStage={handleMoveStage}
          />
        )}

        {activeTab === "analytics" && !drillDown && (
          <AnalyticsDashboard
            stages={stages}
            applications={filteredApplications}
            onDrillDown={(target) => {
              setDrillDown(target);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {activeTab === "analytics" && drillDown && (
          <AnalyticsDrillDownView
            target={drillDown}
            stages={stages}
            applications={filteredApplications}
            onBack={() => setDrillDown(null)}
            onSelectApplication={(app) => setSelectedAppId(app.id)}
            onMoveStage={(id, targetStageId) => handleMoveStage(id, targetStageId)}
          />
        )}

        {activeTab === "table" && (
          <ApplicationsTable
            stages={stages}
            applications={filteredApplications}
            onSelectApplication={(app) => setSelectedAppId(app.id)}
            onMoveStage={(id, targetStageId) => handleMoveStage(id, targetStageId)}
          />
        )}

        {activeTab === "schedule" && (
          <ScheduleView
            applications={filteredApplications}
            onSelectApplication={(app) => setSelectedAppId(app.id)}
            onUpdateInterviewStatus={handleUpdateInterviewStatus}
            onSnoozeFollowUp={handleSnoozeFollowUp}
          />
        )}

        {activeTab === "about" && (
          <AboutGuide
            totalApplications={applications.length}
            stageCount={stages.length}
            onGoToView={(tab) => {
              setActiveTab(tab);
              setDrillDown(null);
            }}
            onOpenAddDialog={() => {
              setAddInitialStage(stages[0]?.id ?? "wishlist");
              setAddDialogOpen(true);
            }}
            onOpenStagesDialog={() => setStagesDialogOpen(true)}
            onOpenCsvDialog={() => setCsvDialogOpen(true)}
          />
        )}

      </main>
      </div>

      <ApplicationDrawer
        application={selectedApplication}
        stages={stages}
        onClose={() => setSelectedAppId(null)}
        onRefresh={refreshWorkspace}
      />

      <AddApplicationDialog
        open={addDialogOpen}
        initialStageId={addInitialStage}
        stages={stages}
        onClose={() => setAddDialogOpen(false)}
        onCreated={refreshWorkspace}
      />

      <ManageStagesDialog
        open={stagesDialogOpen}
        stages={stages}
        onClose={() => setStagesDialogOpen(false)}
        onRefresh={refreshWorkspace}
      />

      <CsvDialog
        open={csvDialogOpen}
        applications={applications}
        onClose={() => setCsvDialogOpen(false)}
        onImported={refreshWorkspace}
      />
    </div>
  );
}
