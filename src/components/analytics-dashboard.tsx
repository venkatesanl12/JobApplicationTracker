"use client";

import React, { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ApplicationDTO, StageDTO } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

interface AnalyticsDashboardProps {
  stages: StageDTO[];
  applications: ApplicationDTO[];
}

const MODE_COLORS: Record<string, string> = {
  remote: "#10b981",
  hybrid: "#6366f1",
  onsite: "#f59e0b",
};

export function AnalyticsDashboard({ stages, applications }: AnalyticsDashboardProps) {
  const stageData = useMemo(() => {
    return stages.map((s) => ({
      name: s.name,
      count: applications.filter((a) => a.stageId === s.id).length,
      color: s.color,
    }));
  }, [stages, applications]);

  const weeklyData = useMemo(() => {
    const buckets = new Map<string, number>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 7 * 86400_000);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      buckets.set(label, 0);
    }

    const bucketKeys = Array.from(buckets.keys());
    for (const app of applications) {
      const refDate = app.appliedAt ? new Date(app.appliedAt) : new Date(app.createdAt);
      const diffWeeks = Math.floor((now.getTime() - refDate.getTime()) / (7 * 86400_000));
      const idx = Math.max(0, Math.min(5, 5 - diffWeeks));
      const key = bucketKeys[idx];
      if (key) buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }

    return bucketKeys.map((week) => ({ week, applications: buckets.get(week) ?? 0 }));
  }, [applications]);

  const workModeData = useMemo(() => {
    const counts: Record<string, number> = { remote: 0, hybrid: 0, onsite: 0 };
    for (const app of applications) {
      counts[app.workMode] = (counts[app.workMode] ?? 0) + 1;
    }
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        color: MODE_COLORS[name] ?? "#64748b",
      }));
  }, [applications]);

  const resumeStats = useMemo(() => {
    const map = new Map<string, { total: number; interviews: number; offers: number }>();
    for (const app of applications) {
      const key = app.resumeVersion?.trim() || "Unspecified";
      const entry = map.get(key) ?? { total: 0, interviews: 0, offers: 0 };
      entry.total += 1;
      if (app.stageId === "screening" || app.stageId === "interview" || app.stageId === "offer" || app.interviews.length > 0) {
        entry.interviews += 1;
      }
      if (app.stageId === "offer") {
        entry.offers += 1;
      }
      map.set(key, entry);
    }
    return Array.from(map.entries())
      .map(([version, stats]) => ({
        version,
        ...stats,
        rate: stats.total > 0 ? Math.round((stats.interviews / stats.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [applications]);

  const sourceStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const app of applications) {
      const src = app.source?.trim() || "Direct / Other";
      map.set(src, (map.get(src) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);
  }, [applications]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Pipeline Funnel by Stage</CardTitle>
          <CardDescription>Current distribution of tracked opportunities across stages</CardDescription>
        </CardHeader>
        <CardContent className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stageData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#141419",
                  border: "1px solid #27272f",
                  borderRadius: "10px",
                  color: "#fafafa",
                }}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                {stageData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Weekly Application Velocity</CardTitle>
          <CardDescription>Applications submitted or logged over the past 6 weeks</CardDescription>
        </CardHeader>
        <CardContent className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
              <defs>
                <linearGradient id="velocityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#141419",
                  border: "1px solid #27272f",
                  borderRadius: "10px",
                  color: "#fafafa",
                }}
              />
              <Area
                type="monotone"
                dataKey="applications"
                stroke="#818cf8"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#velocityGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Work Mode Split & Channels</CardTitle>
          <CardDescription>Remote vs. Hybrid vs. On-site mix and application sources</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={workModeData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={4}
                >
                  {workModeData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#141419",
                    border: "1px solid #27272f",
                    borderRadius: "10px",
                    color: "#fafafa",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col justify-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Top Sources
            </p>
            {sourceStats.map((item) => (
              <div
                key={item.source}
                className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/40 px-3 py-1.5 text-sm"
              >
                <span className="truncate">{item.source}</span>
                <span className="font-semibold text-primary">{item.count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resume Version Performance</CardTitle>
          <CardDescription>Interview traction across the resume versions you submitted</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2.5">
            {resumeStats.map((row) => (
              <div
                key={row.version}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/35 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{row.version}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.total} applied · {row.interviews} progressed · {row.offers} offer
                    {row.offers === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-sm font-bold text-emerald-400">{row.rate}%</span>
                  <p className="text-[10px] text-muted-foreground">traction</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
