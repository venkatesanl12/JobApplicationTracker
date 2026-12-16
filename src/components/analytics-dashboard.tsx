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
import { ChevronRight, MousePointerClick } from "lucide-react";
import { UNKNOWN_SOURCE_LABEL, UNSPECIFIED_RESUME_LABEL } from "@/lib/types";
import type { AnalyticsDrillDown, ApplicationDTO, StageDTO } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

interface AnalyticsDashboardProps {
  stages: StageDTO[];
  applications: ApplicationDTO[];
  onDrillDown: (target: AnalyticsDrillDown) => void;
}

function ClickHint({ children }: { children: React.ReactNode }) {
  return (
    <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-primary/80">
      <MousePointerClick className="h-3 w-3" />
      {children}
    </span>
  );
}

interface StageBreakdownItem {
  id: string;
  name: string;
  color: string;
  count: number;
}

interface ChartTooltipEntry {
  name?: string | number;
  value?: string | number;
  color?: string;
  payload?: {
    name?: string;
    color?: string;
    fill?: string;
    stageBreakdown?: StageBreakdownItem[];
  };
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipEntry[];
  label?: string | number;
  /** Unit shown after the value, e.g. "application". */
  unit?: string;
  /** Shows a "click to view" hint when the chart segment is clickable. */
  clickable?: boolean;
}

/**
 * Theme-aware tooltip for all Analytics charts. The Recharts default renders Pie
 * tooltip text in black, which was invisible on the dark tooltip background.
 */
function ChartTooltip({ active, payload, label, unit = "application", clickable }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  const title = entry.payload?.name ?? label ?? entry.name;
  const color = entry.payload?.color ?? entry.payload?.fill ?? entry.color ?? "var(--primary)";
  const value = Number(entry.value ?? 0);
  const breakdown = entry.payload?.stageBreakdown;

  return (
    <div className="min-w-[170px] rounded-xl border border-border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
      <div className="flex items-center gap-2 text-xs font-semibold">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        {title}
      </div>
      <p className="mt-1 text-sm">
        <span className="font-bold">{value}</span>{" "}
        <span className="text-muted-foreground">
          {unit}
          {value === 1 ? "" : "s"}
        </span>
      </p>
      {breakdown && breakdown.length > 0 && (
        <div className="mt-1.5 space-y-1 border-t border-border pt-1.5">
          {breakdown.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                {s.name}
              </span>
              <span className="font-semibold text-foreground">{s.count}</span>
            </div>
          ))}
        </div>
      )}
      {clickable && value > 0 && (
        <p className="mt-1.5 flex items-center gap-1 border-t border-border pt-1.5 text-[11px] font-medium text-primary">
          <MousePointerClick className="h-3 w-3" />
          Click to view records
        </p>
      )}
    </div>
  );
}

const MODE_COLORS: Record<string, string> = {
  remote: "#0f766e",
  hybrid: "#0284c7",
  onsite: "#d97706",
};

export function AnalyticsDashboard({ stages, applications, onDrillDown }: AnalyticsDashboardProps) {
  const stageData = useMemo(() => {
    return stages.map((s) => ({
      id: s.id,
      name: s.name,
      count: applications.filter((a) => a.stageId === s.id).length,
      color: s.color,
    }));
  }, [stages, applications]);

  const weeklyData = useMemo(() => {
    const buckets = new Map<string, { count: number; byStage: Map<string, number> }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 7 * 86400_000);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      buckets.set(label, { count: 0, byStage: new Map() });
    }

    const bucketKeys = Array.from(buckets.keys());
    for (const app of applications) {
      const refDate = app.appliedAt ? new Date(app.appliedAt) : new Date(app.createdAt);
      const diffWeeks = Math.floor((now.getTime() - refDate.getTime()) / (7 * 86400_000));
      const idx = Math.max(0, Math.min(5, 5 - diffWeeks));
      const key = bucketKeys[idx];
      const bucket = key ? buckets.get(key) : undefined;
      if (bucket) {
        bucket.count += 1;
        bucket.byStage.set(app.stageId, (bucket.byStage.get(app.stageId) ?? 0) + 1);
      }
    }

    const stageMap = new Map(stages.map((s) => [s.id, s]));

    return bucketKeys.map((week) => {
      const bucket = buckets.get(week);
      const stageBreakdown: StageBreakdownItem[] = [];
      if (bucket) {
        for (const s of stages) {
          const count = bucket.byStage.get(s.id) ?? 0;
          if (count > 0) {
            stageBreakdown.push({ id: s.id, name: s.name, color: s.color, count });
          }
        }
        for (const [stageId, count] of bucket.byStage.entries()) {
          if (!stageMap.has(stageId) && count > 0) {
            stageBreakdown.push({ id: stageId, name: stageId, color: "#64748b", count });
          }
        }
      }
      return {
        week,
        applications: bucket?.count ?? 0,
        stageBreakdown,
      };
    });
  }, [applications, stages]);

  const workModeData = useMemo(() => {
    const counts: Record<string, number> = { remote: 0, hybrid: 0, onsite: 0 };
    for (const app of applications) {
      counts[app.workMode] = (counts[app.workMode] ?? 0) + 1;
    }
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({
        id: name,
        name: name === "onsite" ? "On-site" : name.charAt(0).toUpperCase() + name.slice(1),
        value,
        color: MODE_COLORS[name] ?? "#64748b",
      }));
  }, [applications]);

  const resumeStats = useMemo(() => {
    const map = new Map<string, { total: number; interviews: number; offers: number }>();
    for (const app of applications) {
      const key = app.resumeVersion?.trim() || UNSPECIFIED_RESUME_LABEL;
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
      const src = app.source?.trim() || UNKNOWN_SOURCE_LABEL;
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
          <CardDescription>
            Current distribution of tracked opportunities across stages
            <ClickHint>Click a bar to view the applications in that stage</ClickHint>
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[280px] [&_.recharts-bar-rectangle:hover]:opacity-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stageData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip
                cursor={{ fill: "rgba(15,118,110,0.08)" }}
                wrapperStyle={{ zIndex: 20, pointerEvents: "none" }}
                content={<ChartTooltip clickable />}
              />
              <Bar dataKey="count" radius={[8, 8, 0, 0]} minPointSize={2}>
                {stageData.map((entry) => (
                  <Cell
                    key={entry.id}
                    fill={entry.color}
                    cursor="pointer"
                    onClick={() =>
                      onDrillDown({
                        kind: "stage",
                        value: entry.id,
                        label: entry.name,
                        color: entry.color,
                      })
                    }
                  />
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
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip
                wrapperStyle={{ zIndex: 20, pointerEvents: "none" }}
                content={<ChartTooltip />}
              />
              <Area
                type="monotone"
                dataKey="applications"
                stroke="#0f766e"
                strokeWidth={2.25}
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
          <CardDescription>
            Remote vs. Hybrid vs. On-site mix and application sources
            <ClickHint>Click a work mode slice or a source to view its applications</ClickHint>
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-[210px] [&_.recharts-pie-sector:hover]:opacity-80">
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
                    <Cell
                      key={entry.id}
                      fill={entry.color}
                      cursor="pointer"
                      onClick={() =>
                        onDrillDown({
                          kind: "workMode",
                          value: entry.id,
                          label: entry.name,
                          color: entry.color,
                        })
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  wrapperStyle={{ zIndex: 20, pointerEvents: "none" }}
                  content={<ChartTooltip clickable />}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col justify-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Top Sources
            </p>
            {sourceStats.map((item) => (
              <button
                type="button"
                key={item.source}
                title={`View ${item.count} application${item.count === 1 ? "" : "s"} from ${item.source}`}
                onClick={() =>
                  onDrillDown({ kind: "source", value: item.source, label: item.source })
                }
                className="group flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 py-1.5 text-left text-sm transition-colors hover:border-primary/50 hover:bg-primary/10"
              >
                <span className="truncate">{item.source}</span>
                <span className="flex shrink-0 items-center gap-1 font-semibold text-primary">
                  {item.count}
                  <ChevronRight className="h-3.5 w-3.5 opacity-40 transition-opacity group-hover:opacity-100" />
                </span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resume Version Performance</CardTitle>
          <CardDescription>
            Interview traction across the resume versions you submitted
            <ClickHint>Click a resume version to view its applications</ClickHint>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2.5">
            {resumeStats.map((row) => (
              <button
                type="button"
                key={row.version}
                title={`View ${row.total} application${row.total === 1 ? "" : "s"} using ${row.version}`}
                onClick={() =>
                  onDrillDown({
                    kind: "resumeVersion",
                    value: row.version,
                    label: row.version,
                  })
                }
                className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/35 px-3.5 py-2.5 text-left transition-colors hover:border-primary/50 hover:bg-primary/10"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{row.version}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.total} applied · {row.interviews} progressed · {row.offers} offer
                    {row.offers === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="text-right">
                    <span className="text-sm font-bold text-emerald-500 dark:text-emerald-400">
                      {row.rate}%
                    </span>
                    <p className="text-[10px] text-muted-foreground">traction</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-40 transition-opacity group-hover:text-primary group-hover:opacity-100" />
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
