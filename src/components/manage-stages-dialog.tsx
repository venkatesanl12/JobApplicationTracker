"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { StageDTO } from "@/lib/types";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";

interface ManageStagesDialogProps {
  open: boolean;
  stages: StageDTO[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

const PRESET_COLORS = [
  "#64748b",
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#10b981",
  "#ec4899",
  "#06b6d4",
  "#ef4444",
];

export function ManageStagesDialog({
  open,
  stages,
  onClose,
  onRefresh,
}: ManageStagesDialogProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [error, setError] = useState<string | null>(null);

  async function handleAddStage(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    const res = await fetch("/api/stages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), color }),
    });
    if (res.ok) {
      setName("");
      await onRefresh();
    } else {
      const data = await res.json();
      setError(data.error || "Failed to add column");
    }
  }

  async function handleDeleteStage(id: string) {
    setError(null);
    const res = await fetch(`/api/stages?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await onRefresh();
    } else {
      const data = await res.json();
      setError(data.error || "Failed to delete column");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Customize Kanban Stages</DialogTitle>
          <DialogDescription>
            Add custom pipeline columns for take-home assignments, executive chats, or negotiations.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        <form onSubmit={handleAddStage} className="mb-4 space-y-3 rounded-xl border border-border bg-muted/35 p-3.5">
          <div className="flex gap-2">
            <Input
              placeholder="New column name (e.g., Take-Home)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Color:</span>
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${
                  color === c ? "scale-125 ring-2 ring-white/80" : "opacity-75 hover:opacity-100"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </form>

        <div className="space-y-2">
          {stages.map((stage) => (
            <div
              key={stage.id}
              className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: stage.color }}
                />
                <span className="text-sm font-medium">{stage.name}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-rose-400"
                onClick={() => void handleDeleteStage(stage.id)}
                title="Delete column (must be empty)"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
