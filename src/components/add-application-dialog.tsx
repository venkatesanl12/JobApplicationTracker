"use client";

import React, { useEffect, useState } from "react";
import type { StageDTO } from "@/lib/types";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input, Label, Textarea } from "./ui/input";
import { Select } from "./ui/select";

interface AddApplicationDialogProps {
  open: boolean;
  initialStageId: string;
  stages: StageDTO[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function AddApplicationDialog({
  open,
  initialStageId,
  stages,
  onClose,
  onCreated,
}: AddApplicationDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [stageId, setStageId] = useState(initialStageId);
  const [workMode, setWorkMode] = useState("remote");
  const [location, setLocation] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [priority, setPriority] = useState("medium");
  const [jobUrl, setJobUrl] = useState("");
  const [source, setSource] = useState("LinkedIn");
  const [resumeVersion, setResumeVersion] = useState("");
  const [followUpAt, setFollowUpAt] = useState("");
  const [tags, setTags] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    setStageId(initialStageId);
  }, [initialStageId, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: company.trim(),
          role: role.trim(),
          stageId,
          workMode,
          location: location.trim() || null,
          salaryMin: salaryMin ? Number(salaryMin) : null,
          salaryMax: salaryMax ? Number(salaryMax) : null,
          priority,
          jobUrl: jobUrl.trim() || null,
          source: source.trim() || null,
          resumeVersion: resumeVersion.trim() || null,
          followUpAt: followUpAt || null,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          notes: notes.trim() || null,
        }),
      });
      if (res.ok) {
        setCompany("");
        setRole("");
        setLocation("");
        setSalaryMin("");
        setSalaryMax("");
        setJobUrl("");
        setResumeVersion("");
        setFollowUpAt("");
        setTags("");
        setNotes("");
        await onCreated();
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Job Application</DialogTitle>
          <DialogDescription>
            Track a new role on your Kanban board with compensation, resume version, and follow-ups.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Company *</Label>
              <Input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g., Vercel"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label>Role Title *</Label>
              <Input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Senior Full-Stack Engineer"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label>Status Column</Label>
              <Select
                value={stageId}
                onChange={(e) => setStageId(e.target.value)}
                className="mt-1"
              >
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
            <div>
              <Label>Work Mode</Label>
              <Select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="mt-1"
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </Select>
            </div>
            <div>
              <Label>Location</Label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Remote (US) / NYC"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Salary Min (USD)</Label>
              <Input
                type="number"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                placeholder="160000"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Salary Max (USD)</Label>
              <Input
                type="number"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                placeholder="210000"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Resume Version</Label>
              <Input
                value={resumeVersion}
                onChange={(e) => setResumeVersion(e.target.value)}
                placeholder="Fullstack_v4.pdf"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Follow-up Date</Label>
              <Input
                type="date"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Source</Label>
              <Input
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="LinkedIn / Referral / Company Site"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Job Posting URL</Label>
              <Input
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label>Tags (comma-separated)</Label>
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Next.js, Referral, Dream Role"
              className="mt-1"
            />
          </div>

          <div>
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key requirements, referral contact, or interview prep notes..."
              rows={2}
              className="mt-1"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Adding..." : "Add Application"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
