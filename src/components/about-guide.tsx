"use client";

import React from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Columns3,
  FileSpreadsheet,
  Filter,
  Kanban,
  Layers,
  MessageSquarePlus,
  Plus,
  Sparkles,
  Table2,
  Users,
} from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

interface AboutGuideProps {
  totalApplications: number;
  stageCount: number;
  onGoToView: (tab: "kanban" | "analytics" | "table" | "schedule") => void;
  onOpenAddDialog: () => void;
  onOpenStagesDialog: () => void;
  onOpenCsvDialog: () => void;
}

interface AboutHomeSectionProps {
  onOpenFullGuide: () => void;
  onOpenAddDialog: () => void;
  onGoToView: (tab: "kanban" | "analytics" | "table" | "schedule") => void;
}

const HOW_TO_STEPS = [
  {
    step: "01",
    title: "Add & Categorize Applications",
    shortSummary:
      "Click Add Application (or + inside any column) to save the company, role, salary range, job link, resume version, and follow-up date.",
    icon: Plus,
    accent: "text-indigo-400 bg-indigo-500/15 border-indigo-500/30",
    description:
      "Click Add Application in the top bar—or the + button inside any Kanban column—to log a new job opportunity.",
    bullets: [
      "Record company, role, starting stage, priority (High, Medium, Low), and work mode (Remote, Hybrid, On-site).",
      "Save salary range, job posting URL, source, resume version, follow-up reminder date, tags, and notes.",
    ],
  },
  {
    step: "02",
    title: "Move Roles Across Your Pipeline",
    shortSummary:
      "Drag and drop cards across Kanban columns as your application advances, or customize stages anytime with Columns.",
    icon: Kanban,
    accent: "text-violet-400 bg-violet-500/15 border-violet-500/30",
    description:
      "Keep every opportunity up to date visually as you progress from Wishlist to Offer.",
    bullets: [
      "Drag and drop cards between columns on the Kanban board, or change status inline from the Table view.",
      "Click Columns in the top header to add custom stages (e.g., Take-Home) or remove empty columns.",
    ],
  },
  {
    step: "03",
    title: "Manage Details, Interviews & Contacts",
    shortSummary:
      "Click any card or table row to edit details, schedule interview rounds, store recruiter contacts, and log timeline notes.",
    icon: Users,
    accent: "text-sky-400 bg-sky-500/15 border-sky-500/30",
    description:
      "Click any application card or table row to open its slide-over panel with four dedicated tabs.",
    bullets: [
      "Details: Edit compensation, resume/cover letter versions, follow-up date, job description, and notes.",
      "Interviews & Contacts: Add interview rounds with meeting links and prep notes, and save recruiter or hiring manager contacts.",
      "Timeline: Add custom notes alongside automatic history whenever an application changes stage.",
    ],
  },
  {
    step: "04",
    title: "Stay Ahead of Interviews & Follow-ups",
    shortSummary:
      "Use the Schedule tab to join upcoming interviews, mark rounds complete, and manage or snooze follow-up reminders.",
    icon: CalendarClock,
    accent: "text-amber-400 bg-amber-500/15 border-amber-500/30",
    description:
      "Never miss an upcoming interview round or a recruiter check-in date.",
    bullets: [
      "Open the Schedule tab to view upcoming and completed interviews, open call links, or mark rounds complete.",
      "Review follow-up reminders, snooze dates with one click, or click the Follow-ups Overdue KPI card to isolate overdue roles.",
    ],
  },
  {
    step: "05",
    title: "Search, Filter & Analyze Your Funnel",
    shortSummary:
      "Filter by keyword, stage, priority, or work mode, and check Analytics to see response rates and top-performing resumes.",
    icon: BarChart3,
    accent: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
    description:
      "See which roles, channels, and resume versions are getting the best response.",
    bullets: [
      "Search by company, role, location, tags, resume, or notes, and combine with Stage, Priority, and Work Mode filters.",
      "Open Analytics to view stage distribution, 6-week application pace, work-mode mix, top sources, and resume conversion rates.",
    ],
  },
  {
    step: "06",
    title: "Import & Export Spreadsheets (CSV)",
    shortSummary:
      "Download a CSV template to bulk-import existing applications from a spreadsheet, or export a backup anytime.",
    icon: FileSpreadsheet,
    accent: "text-rose-400 bg-rose-500/15 border-rose-500/30",
    description:
      "Bring in existing job spreadsheets or back up your tracker whenever you want.",
    bullets: [
      "Click Import / Export in the header to download a sample CSV template or upload your own CSV file.",
      "Export your entire pipeline as a dated CSV spreadsheet with one click.",
    ],
  },
];

const VIEW_SUMMARIES = [
  {
    name: "Kanban",
    tab: "kanban" as const,
    icon: Kanban,
    summary: "Drag-and-drop pipeline columns with quick-add, priority badges, salary ranges, and overdue alerts.",
  },
  {
    name: "Analytics",
    tab: "analytics" as const,
    icon: BarChart3,
    summary: "Charts for stage funnel counts, 6-week application pace, work-mode mix, sources, and resume performance.",
  },
  {
    name: "Table",
    tab: "table" as const,
    icon: Table2,
    summary: "Sortable spreadsheet view for comparing compensation, priorities, applied dates, and inline stage updates.",
  },
  {
    name: "Schedule",
    tab: "schedule" as const,
    icon: CalendarClock,
    summary: "Dedicated agenda for upcoming interview rounds, video call links, and overdue or upcoming follow-ups.",
  },
];

export function AboutHomeSection({
  onOpenFullGuide,
  onOpenAddDialog,
  onGoToView,
}: AboutHomeSectionProps) {
  return (
    <section
      id="about-job-tracker"
      aria-labelledby="about-job-tracker-heading"
      className="rounded-2xl border border-border bg-card/80 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/10 text-primary">
              <Sparkles className="h-3 w-3" />
              User Guide
            </Badge>
            <span className="text-xs text-muted-foreground">
              Everything you need to organize your job search
            </span>
          </div>
          <h2
            id="about-job-tracker-heading"
            className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
          >
            About Job Tracker
          </h2>
          <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            CareerFlow Job Tracker helps you organize every job application in one workspace—from
            saving roles to tracking interviews, recruiter contacts, follow-ups, and offers. Every
            change you make is saved automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button size="sm" onClick={onOpenAddDialog}>
            <Plus className="h-3.5 w-3.5" />
            Add Application
          </Button>
          <Button variant="outline" size="sm" onClick={onOpenFullGuide}>
            <BookOpen className="h-3.5 w-3.5" />
            Open Full Guide
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="mt-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          How to Use This Application
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {HOW_TO_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl border border-border bg-background/50 p-3.5 transition-colors hover:border-primary/40"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${item.accent}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <span className="block font-mono text-[10px] font-semibold text-muted-foreground">
                      STEP {item.step}
                    </span>
                    <h4 className="truncate text-sm font-semibold text-foreground">
                      {item.title}
                    </h4>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {item.shortSummary}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
        <span>
          Quick tip: Switch between{" "}
          <button
            type="button"
            onClick={() => onGoToView("kanban")}
            className="font-medium text-foreground hover:text-primary hover:underline cursor-pointer"
          >
            Kanban
          </button>
          ,{" "}
          <button
            type="button"
            onClick={() => onGoToView("table")}
            className="font-medium text-foreground hover:text-primary hover:underline cursor-pointer"
          >
            Table
          </button>
          ,{" "}
          <button
            type="button"
            onClick={() => onGoToView("schedule")}
            className="font-medium text-foreground hover:text-primary hover:underline cursor-pointer"
          >
            Schedule
          </button>
          , and{" "}
          <button
            type="button"
            onClick={() => onGoToView("analytics")}
            className="font-medium text-foreground hover:text-primary hover:underline cursor-pointer"
          >
            Analytics
          </button>{" "}
          anytime—your search and filters stay active across views.
        </span>
      </div>
    </section>
  );
}

export function AboutGuide({
  totalApplications,
  stageCount,
  onGoToView,
  onOpenAddDialog,
  onOpenStagesDialog,
  onOpenCsvDialog,
}: AboutGuideProps) {
  return (
    <div className="space-y-5">
      {/* About Hero Card */}
      <Card className="overflow-hidden border-primary/25 bg-gradient-to-br from-card via-card to-primary/5">
        <CardContent className="p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="gap-1 px-2.5 py-0.5">
                  <Sparkles className="h-3 w-3" />
                  End-User Guide
                </Badge>
                <Badge variant="outline" className="text-muted-foreground">
                  {totalApplications} tracked {totalApplications === 1 ? "application" : "applications"} · {stageCount} pipeline stages
                </Badge>
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                About Job Tracker
              </h2>

              <p className="text-sm leading-relaxed text-muted-foreground">
                CareerFlow Job Tracker is your all-in-one job search workspace. Instead of juggling
                scattered spreadsheets, calendar invites, and browser bookmarks, you can manage every
                role in one place—from saving an opening to tracking interviews, recruiter contacts,
                follow-ups, and final offers. All updates are saved automatically.
              </p>

              <div className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  Customizable Kanban Pipeline
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1">
                  <MessageSquarePlus className="h-3.5 w-3.5 text-amber-400" />
                  Interview & Contact Logs
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1">
                  <Filter className="h-3.5 w-3.5 text-emerald-400" />
                  Instant Search & Analytics
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 lg:flex-col lg:items-stretch lg:min-w-[210px]">
              <Button onClick={onOpenAddDialog} className="justify-center">
                <Plus className="h-4 w-4" />
                Add Application
              </Button>
              <Button
                variant="outline"
                onClick={() => onGoToView("kanban")}
                className="justify-center"
              >
                <Kanban className="h-4 w-4" />
                Go to Kanban Board
              </Button>
              <Button
                variant="outline"
                onClick={onOpenCsvDialog}
                className="justify-center"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Import / Export CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Step-by-step How to Use */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              How to Use This Application
            </h3>
            <p className="text-xs text-muted-foreground">
              Follow these six steps to manage your job search from first discovery to offer.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {HOW_TO_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="flex flex-col justify-between transition-colors hover:border-primary/40">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${item.accent}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      STEP {item.step}
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-base">{item.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {item.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 pt-0">
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    {item.bullets.map((bullet, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Views & Toolbar Reference */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Briefcase className="h-4 w-4 text-primary" />
              Workspace Views
            </CardTitle>
            <CardDescription>
              Switch between views anytime using the left navigation pane—your filters apply across every view.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {VIEW_SUMMARIES.map((view) => {
              const Icon = view.icon;
              return (
                <button
                  key={view.tab}
                  type="button"
                  onClick={() => onGoToView(view.tab)}
                  className="group rounded-xl border border-border bg-muted/30 p-3.5 text-left transition-colors hover:border-primary/50 hover:bg-muted/60 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground group-hover:text-primary">
                      <Icon className="h-4 w-4 text-primary" />
                      {view.name}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground group-hover:text-foreground">
                      Open →
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {view.summary}
                  </p>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Columns3 className="h-4 w-4 text-violet-400" />
              Quick Tips & Shortcuts
            </CardTitle>
            <CardDescription>
              Handy controls in the header and KPI strip
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-muted-foreground">
            <div className="rounded-xl border border-border bg-muted/30 p-3">
              <p className="font-semibold text-foreground">Customize Pipeline Columns</p>
              <p className="mt-1">
                Tailor stages (e.g., Technical Test, Final Loop) via{" "}
                <button
                  type="button"
                  onClick={onOpenStagesDialog}
                  className="font-medium text-primary hover:underline cursor-pointer"
                >
                  Columns
                </button>
                .
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-3">
              <p className="font-semibold text-foreground">One-Click Overdue Filter</p>
              <p className="mt-1">
                Click the <span className="font-medium text-foreground">Follow-ups Overdue</span> KPI
                card at the top to immediately isolate roles waiting on a follow-up.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-3">
              <p className="font-semibold text-foreground">Light & Dark Mode</p>
              <p className="mt-1">
                Toggle between dark and light themes anytime using the Sun/Moon button in the top
                right header.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
