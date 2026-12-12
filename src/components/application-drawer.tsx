"use client";

import React, { useEffect, useState } from "react";
import {
  Calendar,
  ExternalLink,
  History,
  Mail,
  Plus,
  Save,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { ApplicationDTO, StageDTO } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input, Label, Textarea } from "./ui/input";
import { Select } from "./ui/select";
import { Sheet, SheetContent, SheetTitle } from "./ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

interface ApplicationDrawerProps {
  application: ApplicationDTO | null;
  stages: StageDTO[];
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function ApplicationDrawer({
  application,
  stages,
  onClose,
  onRefresh,
}: ApplicationDrawerProps) {
  const [saving, setSaving] = useState(false);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [stageId, setStageId] = useState("wishlist");
  const [priority, setPriority] = useState("medium");
  const [workMode, setWorkMode] = useState("remote");
  const [location, setLocation] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [source, setSource] = useState("");
  const [resumeVersion, setResumeVersion] = useState("");
  const [coverLetterVersion, setCoverLetterVersion] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [appliedAt, setAppliedAt] = useState("");
  const [followUpAt, setFollowUpAt] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  // Sub-forms
  const [contactName, setContactName] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactLinkedin, setContactLinkedin] = useState("");

  const [intTitle, setIntTitle] = useState("");
  const [intDate, setIntDate] = useState("");
  const [intFormat, setIntFormat] = useState("video");
  const [intInterviewer, setIntInterviewer] = useState("");
  const [intLink, setIntLink] = useState("");
  const [intPrep, setIntPrep] = useState("");

  const [noteInput, setNoteInput] = useState("");

  useEffect(() => {
    if (!application) return;
    setCompany(application.company);
    setRole(application.role);
    setStageId(application.stageId);
    setPriority(application.priority);
    setWorkMode(application.workMode);
    setLocation(application.location ?? "");
    setSalaryMin(application.salaryMin != null ? String(application.salaryMin) : "");
    setSalaryMax(application.salaryMax != null ? String(application.salaryMax) : "");
    setJobUrl(application.jobUrl ?? "");
    setSource(application.source ?? "");
    setResumeVersion(application.resumeVersion ?? "");
    setCoverLetterVersion(application.coverLetterVersion ?? "");
    setTagsText((application.tags ?? []).join(", "));
    setAppliedAt(toDateInputValue(application.appliedAt));
    setFollowUpAt(toDateInputValue(application.followUpAt));
    setDescription(application.description ?? "");
    setNotes(application.notes ?? "");
  }, [application]);

  if (!application) return null;
  const currentApp = application;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/applications/${currentApp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          role,
          stageId,
          priority,
          workMode,
          location: location || null,
          salaryMin: salaryMin ? Number(salaryMin) : null,
          salaryMax: salaryMax ? Number(salaryMax) : null,
          jobUrl: jobUrl || null,
          source: source || null,
          resumeVersion: resumeVersion || null,
          coverLetterVersion: coverLetterVersion || null,
          tags,
          appliedAt: appliedAt || null,
          followUpAt: followUpAt || null,
          description: description || null,
          notes: notes || null,
        }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      const res = await fetch(`/api/applications/${currentApp.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await onRefresh();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    if (!contactName.trim()) return;
    const res = await fetch(`/api/applications/${currentApp.id}/contacts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: contactName,
        role: contactRole || null,
        email: contactEmail || null,
        linkedinUrl: contactLinkedin || null,
      }),
    });
    if (res.ok) {
      setContactName("");
      setContactRole("");
      setContactEmail("");
      setContactLinkedin("");
      await onRefresh();
    }
  }

  async function handleDeleteContact(contactId: number) {
    await fetch(`/api/applications/${currentApp.id}/contacts?contactId=${contactId}`, {
      method: "DELETE",
    });
    await onRefresh();
  }

  async function handleAddInterview(e: React.FormEvent) {
    e.preventDefault();
    if (!intTitle.trim() || !intDate) return;
    const res = await fetch(`/api/applications/${currentApp.id}/interviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: intTitle,
        scheduledAt: new Date(intDate).toISOString(),
        format: intFormat,
        interviewer: intInterviewer || null,
        meetingLink: intLink || null,
        prepNotes: intPrep || null,
      }),
    });
    if (res.ok) {
      setIntTitle("");
      setIntDate("");
      setIntInterviewer("");
      setIntLink("");
      setIntPrep("");
      await onRefresh();
    }
  }

  async function handleToggleInterview(interviewId: number, status: string) {
    await fetch(`/api/applications/${currentApp.id}/interviews`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interviewId, status }),
    });
    await onRefresh();
  }

  async function handleDeleteInterview(interviewId: number) {
    await fetch(`/api/applications/${currentApp.id}/interviews?interviewId=${interviewId}`, {
      method: "DELETE",
    });
    await onRefresh();
  }

  async function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!noteInput.trim()) return;
    const res = await fetch(`/api/applications/${currentApp.id}/activities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "note", message: noteInput.trim() }),
    });
    if (res.ok) {
      setNoteInput("");
      await onRefresh();
    }
  }

  return (
    <Sheet open={Boolean(application)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="overflow-y-auto p-6">
        <div className="pr-8">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span>{currentApp.company}</span>
            {currentApp.jobUrl && (
              <a
                href={currentApp.jobUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                Job Posting <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <SheetTitle className="mt-1 text-xl">{currentApp.role}</SheetTitle>
        </div>

        <Tabs defaultValue="overview" className="mt-5">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="overview">Details</TabsTrigger>
            <TabsTrigger value="interviews">
              Interviews ({currentApp.interviews.length})
            </TabsTrigger>
            <TabsTrigger value="contacts">
              Contacts ({currentApp.contacts.length})
            </TabsTrigger>
            <TabsTrigger value="timeline">
              Timeline ({currentApp.activities.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Company</Label>
                  <Input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Role Title</Label>
                  <Input
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Pipeline Stage</Label>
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
                    placeholder="San Francisco, CA"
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
                  <Label>Applied Date</Label>
                  <Input
                    type="date"
                    value={appliedAt}
                    onChange={(e) => setAppliedAt(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Follow-up Reminder</Label>
                  <Input
                    type="date"
                    value={followUpAt}
                    onChange={(e) => setFollowUpAt(e.target.value)}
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
                  <Label>Cover Letter Version</Label>
                  <Input
                    value={coverLetterVersion}
                    onChange={(e) => setCoverLetterVersion(e.target.value)}
                    placeholder="Company_Tailored.pdf"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Source</Label>
                  <Input
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder="LinkedIn, Referral, Company Site"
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
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Dream Role, Next.js, Referral"
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Job Description Highlights</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Personal & Prep Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => void handleDelete()}
                  disabled={saving}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Application
                </Button>
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="interviews" className="space-y-4">
            <form
              onSubmit={handleAddInterview}
              className="space-y-3 rounded-xl border border-border bg-muted/35 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Schedule New Interview Round
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Input
                  placeholder="Round title (e.g., System Design)"
                  value={intTitle}
                  onChange={(e) => setIntTitle(e.target.value)}
                  required
                />
                <Input
                  type="datetime-local"
                  value={intDate}
                  onChange={(e) => setIntDate(e.target.value)}
                  required
                />
                <Select value={intFormat} onChange={(e) => setIntFormat(e.target.value)}>
                  <option value="video">Video Call</option>
                  <option value="phone">Phone Screen</option>
                  <option value="onsite">On-site</option>
                  <option value="take_home">Take-home</option>
                </Select>
                <Input
                  placeholder="Interviewer name"
                  value={intInterviewer}
                  onChange={(e) => setIntInterviewer(e.target.value)}
                />
              </div>
              <Input
                placeholder="Meeting link (optional)"
                value={intLink}
                onChange={(e) => setIntLink(e.target.value)}
              />
              <Textarea
                placeholder="Prep notes / topics to review..."
                value={intPrep}
                onChange={(e) => setIntPrep(e.target.value)}
                rows={2}
              />
              <Button type="submit" size="sm">
                <Calendar className="h-3.5 w-3.5" />
                Add Interview Round
              </Button>
            </form>

            <div className="space-y-2.5">
              {currentApp.interviews.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-border bg-background/60 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold">{item.title}</h4>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(item.scheduledAt)} · {item.format.replace("_", " ")}
                        {item.interviewer ? ` · ${item.interviewer}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={
                          item.status === "completed"
                            ? "success"
                            : item.status === "cancelled"
                            ? "danger"
                            : "warning"
                        }
                        className="capitalize"
                      >
                        {item.status}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-rose-400"
                        onClick={() => void handleDeleteInterview(item.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  {item.prepNotes && (
                    <p className="mt-2 text-xs text-muted-foreground">Prep: {item.prepNotes}</p>
                  )}
                  <div className="mt-2.5 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void handleToggleInterview(
                          item.id,
                          item.status === "completed" ? "scheduled" : "completed"
                        )
                      }
                    >
                      {item.status === "completed" ? "Reopen" : "Mark Completed"}
                    </Button>
                    {item.meetingLink && (
                      <Button size="sm" variant="ghost" asChild>
                        <a href={item.meetingLink} target="_blank" rel="noreferrer">
                          Join Link <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {currentApp.interviews.length === 0 && (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No interview rounds logged yet.
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="contacts" className="space-y-4">
            <form
              onSubmit={handleAddContact}
              className="space-y-2.5 rounded-xl border border-border bg-muted/35 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Add Recruiter or Hiring Manager
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Input
                  placeholder="Full name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                />
                <Input
                  placeholder="Role (e.g., Tech Recruiter)"
                  value={contactRole}
                  onChange={(e) => setContactRole(e.target.value)}
                />
                <Input
                  placeholder="Email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
                <Input
                  placeholder="LinkedIn URL"
                  value={contactLinkedin}
                  onChange={(e) => setContactLinkedin(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm">
                <UserPlus className="h-3.5 w-3.5" />
                Add Contact
              </Button>
            </form>

            <div className="space-y-2.5">
              {currentApp.contacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-start justify-between rounded-xl border border-border bg-background/60 p-3.5"
                >
                  <div>
                    <h4 className="text-sm font-semibold">{c.name}</h4>
                    {c.role && <p className="text-xs text-muted-foreground">{c.role}</p>}
                    <div className="mt-1.5 flex flex-wrap gap-3 text-xs">
                      {c.email && (
                        <a
                          href={`mailto:${c.email}`}
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <Mail className="h-3 w-3" /> {c.email}
                        </a>
                      )}
                      {c.linkedinUrl && (
                        <a
                          href={c.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          LinkedIn <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-rose-400"
                    onClick={() => void handleDeleteContact(c.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              {currentApp.contacts.length === 0 && (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No contacts saved yet.
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="timeline" className="space-y-4">
            <form onSubmit={handleAddActivity} className="flex gap-2">
              <Input
                placeholder="Log a quick note or follow-up update..."
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Log
              </Button>
            </form>

            <div className="space-y-2.5">
              {currentApp.activities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/30 p-3 text-xs"
                >
                  <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="text-foreground">{act.message}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatDateTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
