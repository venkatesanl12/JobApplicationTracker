"use client";

import React, { useMemo } from "react";
import {
  BellRing,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Video,
} from "lucide-react";
import type { ApplicationDTO, InterviewDTO } from "@/lib/types";
import { cn, formatDateTime, formatRelativeDate, isOverdue } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

interface ScheduleViewProps {
  applications: ApplicationDTO[];
  onSelectApplication: (app: ApplicationDTO) => void;
  onUpdateInterviewStatus: (
    applicationId: number,
    interviewId: number,
    status: "scheduled" | "completed" | "cancelled"
  ) => Promise<void>;
  onSnoozeFollowUp: (applicationId: number, nextDateIso: string | null) => Promise<void>;
}

export function ScheduleView({
  applications,
  onSelectApplication,
  onUpdateInterviewStatus,
  onSnoozeFollowUp,
}: ScheduleViewProps) {
  const allInterviews = useMemo(() => {
    const list: { interview: InterviewDTO; app: ApplicationDTO }[] = [];
    for (const app of applications) {
      for (const interview of app.interviews) {
        list.push({ interview, app });
      }
    }
    return list.sort(
      (a, b) =>
        new Date(a.interview.scheduledAt).getTime() -
        new Date(b.interview.scheduledAt).getTime()
    );
  }, [applications]);

  const upcomingInterviews = allInterviews.filter((i) => i.interview.status === "scheduled");
  const completedInterviews = allInterviews.filter((i) => i.interview.status !== "scheduled");

  const followUps = useMemo(() => {
    return applications
      .filter((a) => Boolean(a.followUpAt))
      .sort(
        (a, b) =>
          new Date(a.followUpAt!).getTime() - new Date(b.followUpAt!).getTime()
      );
  }, [applications]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-amber-400" />
            Interview Schedule
          </CardTitle>
          <CardDescription>
            Upcoming rounds, meeting links, and completed interview feedback
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {upcomingInterviews.length === 0 && (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No scheduled interviews right now. Open any application card to add one.
            </p>
          )}
          {upcomingInterviews.map(({ interview, app }) => (
            <div
              key={interview.id}
              onClick={() => onSelectApplication(app)}
              className="rounded-xl border border-border bg-muted/35 p-3.5 transition-colors hover:border-primary/50 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-primary">{app.company} · {app.role}</p>
                  <h4 className="text-sm font-semibold text-foreground">{interview.title}</h4>
                </div>
                <Badge variant="warning" className="capitalize">
                  {interview.format.replace("_", " ")}
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDateTime(interview.scheduledAt)} ({interview.durationMinutes}m)
                </span>
                {interview.interviewer && <span>with {interview.interviewer}</span>}
              </div>
              {interview.prepNotes && (
                <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                  Prep: {interview.prepNotes}
                </p>
              )}
              <div
                className="mt-3 flex flex-wrap items-center gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                {interview.meetingLink && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={interview.meetingLink} target="_blank" rel="noreferrer">
                      <Video className="h-3.5 w-3.5" />
                      Join Call
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    void onUpdateInterviewStatus(app.id, interview.id, "completed")
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Mark Completed
                </Button>
              </div>
            </div>
          ))}

          {completedInterviews.length > 0 && (
            <div className="pt-2">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Recent Completed / Past
              </p>
              <div className="space-y-2">
                {completedInterviews.slice(0, 5).map(({ interview, app }) => (
                  <div
                    key={interview.id}
                    onClick={() => onSelectApplication(app)}
                    className="flex items-center justify-between rounded-lg border border-border/60 bg-background/50 px-3 py-2 text-xs hover:border-primary/40 cursor-pointer"
                  >
                    <div>
                      <span className="font-medium text-foreground">{app.company}</span>
                      <span className="text-muted-foreground"> — {interview.title}</span>
                    </div>
                    <Badge variant="success" className="capitalize">
                      {interview.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellRing className="h-4 w-4 text-rose-400" />
            Follow-up Reminders
          </CardTitle>
          <CardDescription>
            Applications with scheduled or overdue check-ins
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {followUps.length === 0 && (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No follow-up dates set. Set a follow-up reminder inside any application drawer.
            </p>
          )}
          {followUps.map((app) => {
            const overdue = isOverdue(app.followUpAt);
            const nextWeekIso = new Date(Date.now() + 7 * 86400_000).toISOString();
            return (
              <div
                key={app.id}
                onClick={() => onSelectApplication(app)}
                className={cn(
                  "flex flex-col gap-2 rounded-xl border p-3.5 transition-colors hover:border-primary/50 cursor-pointer sm:flex-row sm:items-center sm:justify-between",
                  overdue
                    ? "border-rose-500/40 bg-rose-500/5"
                    : "border-border bg-muted/35"
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">{app.company}</span>
                    <Badge variant={overdue ? "danger" : "outline"}>
                      {overdue
                        ? `Overdue · ${formatRelativeDate(app.followUpAt)}`
                        : formatRelativeDate(app.followUpAt)}
                    </Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{app.role}</p>
                </div>
                <div
                  className="flex shrink-0 items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void onSnoozeFollowUp(app.id, nextWeekIso)}
                  >
                    +7 days
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void onSnoozeFollowUp(app.id, null)}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
