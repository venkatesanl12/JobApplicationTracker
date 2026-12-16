"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Columns3,
  FileSpreadsheet,
  GraduationCap,
  Kanban,
  Play,
  PlayCircle,
  Plus,
  Sparkles,
  Table2,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

interface ResourcesTrainingProps {
  onGoToView: (tab: "kanban" | "analytics" | "table" | "schedule") => void;
  onOpenAddDialog: () => void;
  onOpenStagesDialog: () => void;
  onOpenCsvDialog: () => void;
}

interface VideoLesson {
  id: string;
  number: string;
  title: string;
  level: "Beginner" | "Intermediate" | "Workflow";
  duration: string;
  videoSrc: string;
  summary: string;
  actionLabel: string;
  actionTarget: "kanban" | "analytics" | "table" | "schedule" | "csv";
  chapters: { label: string; seconds: number }[];
  takeaways: string[];
}

const VIDEO_LESSONS: VideoLesson[] = [
  {
    id: "getting-started-kanban",
    number: "01",
    title: "Getting Started, Kanban Pipeline & Drawer",
    level: "Beginner",
    duration: "0:18",
    videoSrc: "/tutorials/01-getting-started-kanban.webm",
    summary:
      "Tour the Executive Slate workspace, organize opportunities across Kanban columns, filter with live search, and manage Details, Interviews, Contacts, and Timeline inside the slide-over drawer.",
    actionLabel: "Open Pipeline Board",
    actionTarget: "kanban",
    chapters: [
      { label: "Workspace Tour", seconds: 0 },
      { label: "Kanban & Search", seconds: 3 },
      { label: "Details Drawer", seconds: 7 },
      { label: "Manage Columns", seconds: 14 },
    ],
    takeaways: [
      "Drag cards across stages or update status inline—applied dates and timeline logs update automatically.",
      "Click any card to open the 4-tab drawer for salary notes, interview rounds, recruiter contacts, and history.",
      "Use Columns in the top bar to add custom stages like Take-Home or Hiring Manager Screen.",
    ],
  },
  {
    id: "analytics-drilldowns",
    number: "02",
    title: "Analytics & Interactive Drill-Downs",
    level: "Intermediate",
    duration: "0:15",
    videoSrc: "/tutorials/02-analytics-drilldowns.webm",
    summary:
      "Use interactive charts to inspect your pipeline funnel, weekly velocity status breakdowns, work-mode mix, top application sources, and resume version traction.",
    actionLabel: "Open Analytics",
    actionTarget: "analytics",
    chapters: [
      { label: "Analytics Overview", seconds: 0 },
      { label: "Source Drill-Down", seconds: 3 },
      { label: "Inspect Row Drawer", seconds: 6 },
      { label: "Resume Performance", seconds: 10 },
    ],
    takeaways: [
      "Hover any Weekly Application Velocity point to see the exact status breakdown for that week.",
      "Click any Stage bar, Work Mode slice, Top Source, or Resume Version row to open its filtered records page.",
      "Use the breadcrumb trail or Back to Analytics button to jump back without losing active filters.",
    ],
  },
  {
    id: "table-schedule-csv",
    number: "03",
    title: "Table Sorting, Schedule, CSV & Dark Theme",
    level: "Workflow",
    duration: "0:14",
    videoSrc: "/tutorials/03-table-schedule-csv.webm",
    summary:
      "Compare offers in the sortable Table view, stay ahead of interviews and follow-ups in Schedule, bulk-import or export spreadsheets, and toggle Slate Dark mode.",
    actionLabel: "Open Schedule",
    actionTarget: "schedule",
    chapters: [
      { label: "Sortable Table", seconds: 0 },
      { label: "Interview Schedule", seconds: 4 },
      { label: "CSV Import / Export", seconds: 7 },
      { label: "Theme Toggle", seconds: 10 },
    ],
    takeaways: [
      "Sort applications by Company, Compensation, Applied date, or Follow-up directly in Table view.",
      "Track upcoming rounds, join meeting links, and snooze overdue follow-ups from Schedule.",
      "Export a dated CSV backup anytime or import existing job spreadsheets with automatic stage fallback.",
    ],
  },
];

export function ResourcesTraining({
  onGoToView,
  onOpenAddDialog,
  onOpenStagesDialog,
  onOpenCsvDialog,
}: ResourcesTrainingProps) {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(VIDEO_LESSONS[0].id);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const activeLesson =
    VIDEO_LESSONS.find((l) => l.id === selectedLessonId) ?? VIDEO_LESSONS[0];

  function handleSelectLesson(id: string) {
    setSelectedLessonId(id);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  }

  function handleSeekChapter(seconds: number) {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = seconds;
    void el.play().catch(() => {
      // Autoplay may be blocked if user hasn't interacted with video yet
    });
  }

  function handleLessonAction(target: VideoLesson["actionTarget"]) {
    if (target === "csv") {
      onOpenCsvDialog();
      return;
    }
    onGoToView(target);
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-card via-card to-primary/5">
        <CardContent className="flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="gap-1.5 px-2.5 py-0.5">
                <GraduationCap className="h-3.5 w-3.5" />
                Video Academy &amp; Playbooks
              </Badge>
              <span className="text-xs font-medium text-muted-foreground">
                3 HD walkthroughs · Recorded directly in CareerFlow
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Resources &amp; Training Center
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Watch bite-sized video walkthroughs of every workflow—from building your Kanban
              pipeline to drilling into Analytics charts, scheduling interviews, and importing CSV
              spreadsheets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button size="sm" onClick={onOpenAddDialog}>
              <Plus className="h-4 w-4" />
              Add Application
            </Button>
            <Button variant="outline" size="sm" onClick={() => onGoToView("kanban")}>
              <Kanban className="h-4 w-4" />
              Go to Kanban
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Video Theater + Lesson Playlist */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Video Player Panel */}
        <Card className="xl:col-span-8 overflow-hidden">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                    LESSON {activeLesson.number}
                  </span>
                  <Badge variant="outline" className="text-[11px]">
                    {activeLesson.level}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {activeLesson.duration}
                  </span>
                </div>
                <CardTitle className="text-lg">{activeLesson.title}</CardTitle>
                <CardDescription>{activeLesson.summary}</CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleLessonAction(activeLesson.actionTarget)}
                className="shrink-0"
              >
                {activeLesson.actionLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {/* Embedded HTML5 Video Player */}
            <div className="overflow-hidden rounded-xl border border-border bg-slate-950 shadow-sm">
              <video
                ref={videoRef}
                key={activeLesson.videoSrc}
                src={activeLesson.videoSrc}
                controls
                playsInline
                preload="metadata"
                aria-label={activeLesson.title}
                className="aspect-video w-full bg-slate-950 object-contain"
              >
                Your browser does not support HTML5 video playback.
              </video>
            </div>

            {/* Clickable Chapter Timestamps */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Chapters:
              </span>
              {activeLesson.chapters.map((ch) => (
                <button
                  key={ch.label}
                  type="button"
                  onClick={() => handleSeekChapter(ch.seconds)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                >
                  <Play className="h-3 w-3 text-primary" />
                  <span>{ch.label}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    0:{String(ch.seconds).padStart(2, "0")}
                  </span>
                </button>
              ))}
            </div>

            {/* Key Takeaways */}
            <div className="rounded-xl border border-border bg-muted/40 p-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Key Takeaways
              </p>
              <ul className="space-y-2">
                {activeLesson.takeaways.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2 text-xs leading-relaxed text-foreground sm:text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Lesson Playlist Sidebar */}
        <Card className="xl:col-span-4 flex flex-col">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Video className="h-4 w-4 text-primary" />
              Video Curriculum
            </CardTitle>
            <CardDescription>Select a walkthrough to load it in the player</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-2.5 pt-4">
            {VIDEO_LESSONS.map((lesson) => {
              const isSelected = lesson.id === activeLesson.id;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectLesson(lesson.id)}
                  className={cn(
                    "w-full cursor-pointer rounded-xl border p-3.5 text-left transition-all",
                    isSelected
                      ? "border-primary bg-primary/10 shadow-xs"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <PlayCircle
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isSelected ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        {lesson.number}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {lesson.level}
                      </Badge>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {lesson.duration}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-foreground">{lesson.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {lesson.summary}
                  </p>
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Playbooks & Quick-Reference Resources */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-primary" />
              Job Search Cadence Playbook
            </CardTitle>
            <CardDescription>Recommended weekly routine for consistent offers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
            <p>
              <strong className="text-foreground">1. Capture fast:</strong> Save interesting roles
              in <em>Wishlist</em> with job links and salary bands before tailoring your resume.
            </p>
            <p>
              <strong className="text-foreground">2. Set 7-day follow-ups:</strong> Add a follow-up
              date on every applied role so overdue nudges surface automatically.
            </p>
            <p>
              <strong className="text-foreground">3. Review Analytics weekly:</strong> Compare
              resume version traction and double down on your highest-converting channels.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full"
              onClick={() => onGoToView("analytics")}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Inspect My Analytics
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4 text-amber-500" />
              Interview &amp; Follow-up Checklist
            </CardTitle>
            <CardDescription>Keep every round, link, and recruiter contact in one place</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
            <p>
              <strong className="text-foreground">Before the call:</strong> Save the meeting URL,
              interviewer name, and bulleted prep notes in the card&apos;s <em>Interviews</em> tab.
            </p>
            <p>
              <strong className="text-foreground">Right after:</strong> Mark the round{" "}
              <em>Completed</em> and capture feedback notes while details are fresh.
            </p>
            <p>
              <strong className="text-foreground">Next step:</strong> Log a thank-you note in{" "}
              <em>Timeline</em> and snooze the follow-up date by 3–5 business days.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full"
              onClick={() => onGoToView("schedule")}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Open Schedule View
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
              Data Tools &amp; Workspace Setup
            </CardTitle>
            <CardDescription>Migrate spreadsheets and tailor your pipeline stages</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
            <p>
              Already tracking roles in Excel, Google Sheets, or Notion? Download our CSV template
              to bulk-import up to 200 applications in one step.
            </p>
            <p>
              Export a clean CSV snapshot anytime for offline backups or offer comparison.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <Button variant="outline" size="sm" className="w-full" onClick={onOpenCsvDialog}>
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Open CSV Import / Export
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={onOpenStagesDialog}>
                  <Columns3 className="h-3.5 w-3.5" />
                  Columns
                </Button>
                <Button variant="outline" size="sm" onClick={() => onGoToView("table")}>
                  <Table2 className="h-3.5 w-3.5" />
                  Table View
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
