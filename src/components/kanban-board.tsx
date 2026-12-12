"use client";

import React, { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  BellRing,
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  GripVertical,
  MapPin,
  Plus,
  Sparkles,
} from "lucide-react";
import type { ApplicationDTO, StageDTO } from "@/lib/types";
import { cn, formatRelativeDate, formatSalaryRange, isOverdue } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface KanbanBoardProps {
  stages: StageDTO[];
  applications: ApplicationDTO[];
  onSelectApplication: (app: ApplicationDTO) => void;
  onQuickAdd: (stageId: string) => void;
  onMoveStage: (applicationId: number, targetStageId: string, targetPosition?: number) => Promise<void>;
}

const PRIORITY_STYLES: Record<string, { label: string; badge: "danger" | "warning" | "outline" }> = {
  high: { label: "High", badge: "danger" },
  medium: { label: "Medium", badge: "warning" },
  low: { label: "Low", badge: "outline" },
};

const WORK_MODE_LABEL: Record<string, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

function KanbanCardContent({
  app,
  stages,
  onSelect,
  onMoveStage,
  isOverlay = false,
}: {
  app: ApplicationDTO;
  stages: StageDTO[];
  onSelect?: () => void;
  onMoveStage?: (applicationId: number, targetStageId: string) => void;
  isOverlay?: boolean;
}) {
  const salary = formatSalaryRange(app.salaryMin, app.salaryMax, app.salaryCurrency);
  const upcomingInterviews = app.interviews.filter((i) => i.status === "scheduled");
  const followUpOverdue = isOverdue(app.followUpAt);
  const priorityInfo = PRIORITY_STYLES[app.priority] ?? PRIORITY_STYLES.medium;

  const initials = app.company
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      onClick={onSelect}
      className={cn(
        "group relative rounded-xl border border-border bg-card p-3.5 text-left transition-all",
        !isOverlay &&
          "cursor-pointer hover:border-primary/50 hover:shadow-md hover:shadow-primary/5",
        isOverlay && "shadow-2xl ring-2 ring-primary/60 rotate-[1.2deg]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
            {initials || <Building2 className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-muted-foreground">{app.company}</p>
            <h4 className="truncate text-sm font-semibold text-foreground">{app.role}</h4>
          </div>
        </div>
        <Badge variant={priorityInfo.badge} className="shrink-0 text-[10px] px-2 py-0">
          {priorityInfo.label}
        </Badge>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">
          <MapPin className="h-3 w-3" />
          {WORK_MODE_LABEL[app.workMode] ?? app.workMode}
          {app.location ? ` · ${app.location}` : ""}
        </span>
        {salary && (
          <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-400">
            {salary}
          </span>
        )}
      </div>

      {app.tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {app.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 text-[10px] text-muted-foreground"
            >
              {tag}
            </span>
          ))}
          {app.tags.length > 3 && (
            <span className="text-[10px] text-muted-foreground">+{app.tags.length - 3}</span>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-2">
          {upcomingInterviews.length > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-amber-400">
              <Calendar className="h-3 w-3" />
              {upcomingInterviews.length} round{upcomingInterviews.length > 1 ? "s" : ""}
            </span>
          )}
          {app.followUpAt && (
            <span
              className={cn(
                "inline-flex items-center gap-1 font-medium",
                followUpOverdue ? "text-rose-400" : "text-muted-foreground"
              )}
              title={`Follow up: ${formatRelativeDate(app.followUpAt)}`}
            >
              <BellRing className="h-3 w-3" />
              {followUpOverdue ? `Overdue (${formatRelativeDate(app.followUpAt)})` : formatRelativeDate(app.followUpAt)}
            </span>
          )}
          {!upcomingInterviews.length && !app.followUpAt && app.resumeVersion && (
            <span className="inline-flex items-center gap-1 truncate max-w-[130px]">
              <FileText className="h-3 w-3 shrink-0" />
              <span className="truncate">{app.resumeVersion}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {app.jobUrl && (
            <a
              href={app.jobUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
              title="Open job posting"
            >
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {onMoveStage && (
            <select
              aria-label={`Move ${app.company} stage`}
              value={app.stageId}
              onChange={(e) => onMoveStage(app.id, e.target.value)}
              className="max-w-[100px] rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
            >
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </div>
  );
}

function SortableKanbanCard({
  app,
  stages,
  onSelect,
  onMoveStage,
}: {
  app: ApplicationDTO;
  stages: StageDTO[];
  onSelect: () => void;
  onMoveStage: (applicationId: number, targetStageId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: `app:${app.id}`,
      data: { type: "application", app },
    });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn("relative", isDragging && "opacity-35")}
    >
      <div
        {...attributes}
        {...listeners}
        className="absolute right-2 top-3 z-10 cursor-grab rounded p-1 text-muted-foreground/50 opacity-0 transition-opacity hover:bg-secondary hover:text-foreground group-hover:opacity-100 active:cursor-grabbing"
        title="Drag to move"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </div>
      <div className="group" {...attributes} {...listeners}>
        <KanbanCardContent
          app={app}
          stages={stages}
          onSelect={onSelect}
          onMoveStage={onMoveStage}
        />
      </div>
    </div>
  );
}

function KanbanColumn({
  stage,
  items,
  stages,
  onSelectApplication,
  onQuickAdd,
  onMoveStage,
}: {
  stage: StageDTO;
  items: ApplicationDTO[];
  stages: StageDTO[];
  onSelectApplication: (app: ApplicationDTO) => void;
  onQuickAdd: (stageId: string) => void;
  onMoveStage: (applicationId: number, targetStageId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `stage:${stage.id}`,
    data: { type: "stage", stageId: stage.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[310px] shrink-0 flex-col rounded-2xl border border-border bg-muted/35 p-3 transition-colors",
        isOver && "border-primary/70 bg-primary/5"
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: stage.color }}
          />
          <h3 className="truncate text-sm font-semibold text-foreground">{stage.name}</h3>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {items.length}
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-foreground"
          onClick={() => onQuickAdd(stage.id)}
          title={`Add application to ${stage.name}`}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <SortableContext
        items={items.map((i) => `app:${i.id}`)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex min-h-[260px] flex-1 flex-col gap-2.5">
          {items.map((app) => (
            <SortableKanbanCard
              key={app.id}
              app={app}
              stages={stages}
              onSelect={() => onSelectApplication(app)}
              onMoveStage={onMoveStage}
            />
          ))}
          {items.length === 0 && (
            <button
              type="button"
              onClick={() => onQuickAdd(stage.id)}
              className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border/80 p-6 text-center text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground cursor-pointer"
            >
              <Sparkles className="mb-1.5 h-4 w-4 opacity-60" />
              Drop a role here or click to add
            </button>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function KanbanBoard({
  stages,
  applications,
  onSelectApplication,
  onQuickAdd,
  onMoveStage,
}: KanbanBoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const grouped = useMemo(() => {
    const map = new Map<string, ApplicationDTO[]>();
    for (const s of stages) map.set(s.id, []);
    for (const app of applications) {
      const list = map.get(app.stageId);
      if (list) list.push(app);
      else if (stages[0]) map.get(stages[0].id)?.push(app);
    }
    return map;
  }, [stages, applications]);

  const activeApp = useMemo(() => {
    if (!activeId?.startsWith("app:")) return null;
    const id = Number(activeId.slice(4));
    return applications.find((a) => a.id === id) ?? null;
  }, [activeId, applications]);

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const activeStr = String(active.id);
    const overStr = String(over.id);
    if (!activeStr.startsWith("app:")) return;
    const appId = Number(activeStr.slice(4));
    const draggedApp = applications.find((a) => a.id === appId);
    if (!draggedApp) return;

    let targetStageId = draggedApp.stageId;
    let targetPosition: number | undefined;

    if (overStr.startsWith("stage:")) {
      targetStageId = overStr.slice(6);
      const colApps = grouped.get(targetStageId) ?? [];
      targetPosition = colApps.length;
    } else if (overStr.startsWith("app:")) {
      const overAppId = Number(overStr.slice(4));
      const overApp = applications.find((a) => a.id === overAppId);
      if (!overApp) return;
      targetStageId = overApp.stageId;
      const colApps = grouped.get(targetStageId) ?? [];
      const overIndex = colApps.findIndex((a) => a.id === overAppId);
      targetPosition = overIndex >= 0 ? overIndex : colApps.length;
    }

    if (targetStageId !== draggedApp.stageId || targetPosition !== undefined) {
      await onMoveStage(appId, targetStageId, targetPosition);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {stages.map((stage) => (
          <KanbanColumn
            key={stage.id}
            stage={stage}
            items={grouped.get(stage.id) ?? []}
            stages={stages}
            onSelectApplication={onSelectApplication}
            onQuickAdd={onQuickAdd}
            onMoveStage={(id, targetStage) => void onMoveStage(id, targetStage)}
          />
        ))}
      </div>

      <DragOverlay>
        {activeApp ? (
          <div className="w-[286px]">
            <KanbanCardContent app={activeApp} stages={stages} isOverlay />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
