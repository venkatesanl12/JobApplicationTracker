"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BellRing,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Columns3,
  FileSpreadsheet,
  GraduationCap,
  Home,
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
import { ResourcesTraining } from "./resources-training";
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
  const [activeTab, setActiveTab] = useState<
    "kanban" | "analytics" | "table" | "schedule" | "about" | "resources"
  >("about");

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

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("careerflow-theme");
      if (saved === "dark") {
        document.documentElement.classList.add("dark");
        setIsDark(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleTheme() {
    const html = document.documentElement;
    if (isDark) {
      html.classList.remove("dark");
      setIsDark(false);
      try {
        window.localStorage.setItem("careerflow-theme", "light");
      } catch {
        // ignore
      }
    } else {
      html.classList.add("dark");
      setIsDark(true);
      try {
        window.localStorage.setItem("careerflow-theme", "dark");
      } catch {
        // ignore
      }
    }
  }

  function goHome() {
    setActiveTab("about");
    setDrillDown(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const viewMeta: Record<typeof activeTab, { title: string; subtitle: string }> = {
    about: {
      title: "About CareerFlow",
      subtitle: "Quick guide to organizing your applications, interviews, and offers",
    },
    kanban: {
      title: "Pipeline Board",
      subtitle: "Drag applications across stages or click any card to inspect details",
    },
    analytics: {
      title: drillDown ? `Analytics · ${drillDown.label}` : "Analytics & Insights",
      subtitle: drillDown
        ? "Filtered application records for the selected chart segment"
        : "Pipeline funnel, weekly velocity, work modes, channels, and resume traction",
    },
    table: {
      title: "Applications Table",
      subtitle: "Sort, compare compensation, and update stages inline",
    },
    schedule: {
      title: "Interview & Follow-up Schedule",
      subtitle: "Upcoming interview rounds, meeting links, and follow-up reminders",
    },
    resources: {
      title: "Resources and Training",
      subtitle: "Video tutorials, interactive walkthroughs, and job-search playbooks",
    },
  };

  const navItems = [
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
    {
      id: "resources" as const,
      label: "Resources & Training",
      icon: GraduationCap,
      badge: 3,
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground lg:flex">
      {/* Full-Height Left Sidebar (Desktop) */}
      <aside
        aria-label="Job Tracker Views"
        className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-sidebar-border bg-sidebar px-4 py-5"
      >
        <div className="space-y-6">
          {/* Brand (clicks to Home Page) */}
          <button
            type="button"
            onClick={goHome}
            title="CareerFlow — Home Page"
            aria-label="CareerFlow — Go to Home Page"
            className="group flex w-full cursor-pointer items-center gap-3 border-b border-sidebar-border pb-4 text-left transition-opacity hover:opacity-90"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-blue-600/30 transition-transform group-hover:scale-105">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-slate-50 group-hover:text-white">
                CareerFlow
              </h1>
              <span className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live Postgres
              </span>
            </div>
          </button>

          {/* Primary Nav */}
          <div>
            <p className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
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
                        ? "bg-primary text-primary-foreground shadow-sm shadow-blue-600/25"
                        : "text-slate-300 hover:bg-white/8 hover:text-white"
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
                            ? "bg-white/20 text-white"
                            : "bg-white/10 text-slate-300"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Sidebar Summary & Theme Toggle */}
        <div className="space-y-3 border-t border-sidebar-border pt-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Pulse
            </p>
            <div className="space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center justify-between">
                <span>Active Roles</span>
                <span className="font-semibold text-slate-100 tabular-nums">{kpis.active}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Pipeline Stages</span>
                <span className="font-semibold text-slate-100 tabular-nums">{stages.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Overdue Follow-ups</span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    kpis.overdueFollowUps > 0 ? "text-rose-400" : "text-slate-100"
                  )}
                >
                  {kpis.overdueFollowUps}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-blue-400" />}
              {isDark ? "Slate Dark" : "Executive Slate"}
            </span>
            <span className="text-[11px] text-slate-400">
              {isDark ? "Light" : "Dark"}
            </span>
          </button>
        </div>
      </aside>

      {/* Right Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Slim Contextual Top Command Header */}
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={goHome}
                title="CareerFlow — Home Page"
                aria-label="CareerFlow — Go to Home Page"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform hover:scale-105 lg:hidden"
              >
                <Briefcase className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold tracking-tight text-foreground">
                  {viewMeta[activeTab].title}
                </h2>
                <p className="hidden truncate text-xs text-muted-foreground sm:block">
                  {viewMeta[activeTab].subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={activeTab === "about" ? "secondary" : "outline"}
                size="icon"
                onClick={goHome}
                title="Home Page"
                aria-label="Home Page"
              >
                <Home className="h-4 w-4" />
              </Button>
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
                className="lg:hidden"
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

          {/* Mobile / Tablet Compact Navigation Strip */}
          <div className="border-t border-sidebar-border bg-sidebar px-4 py-2 sm:px-6 lg:hidden">
            <nav className="flex items-center gap-1.5 overflow-x-auto">
              {navItems.map((item) => {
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
                      "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                    {item.badge !== null && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums",
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-white/10 text-slate-300"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-5 sm:px-6">
          {/* KPI Summary Strip & Filters (shown on operational views) */}
          {activeTab !== "about" && activeTab !== "resources" && (
            <>
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <div className="rounded-2xl border border-border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>Total Tracked</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Briefcase className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{kpis.total}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{kpis.active} active in pipeline</p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>Response Rate</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                      <TrendingUp className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{kpis.responseRate}%</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Submitted roles progressing</p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>Upcoming Interviews</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
                      <CalendarClock className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{kpis.scheduledRounds}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Scheduled rounds</p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>Offers Received</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-emerald-600 dark:text-emerald-400">
                    {kpis.offers}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Ready to review &amp; negotiate</p>
                </div>

                <button
                  type="button"
                  onClick={() => setOverdueOnly((v) => !v)}
                  className={cn(
                    "col-span-2 rounded-2xl border p-4 text-left shadow-xs transition-all sm:col-span-1 cursor-pointer",
                    overdueOnly
                      ? "border-rose-500 bg-rose-500/10"
                      : "border-border bg-card hover:border-rose-500/50 hover:shadow-sm"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>Follow-ups Overdue</span>
                    <span
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-lg",
                        kpis.overdueFollowUps > 0
                          ? "bg-rose-500/12 text-rose-600 dark:text-rose-400"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <BellRing className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p
                    className={cn(
                      "mt-2 text-2xl font-bold tracking-tight tabular-nums",
                      kpis.overdueFollowUps > 0 ? "text-rose-600 dark:text-rose-400" : "text-foreground"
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
              <section className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-card p-3 shadow-xs">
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
            </>
          )}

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

        {activeTab === "resources" && (
          <ResourcesTraining
            onGoToView={(tab) => {
              setActiveTab(tab);
              setDrillDown(null);
              window.scrollTo({ top: 0, behavior: "smooth" });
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
