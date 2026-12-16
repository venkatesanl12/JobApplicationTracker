export interface StageDTO {
  id: string;
  name: string;
  color: string;
  position: number;
  isTerminal: boolean;
}

export interface ContactDTO {
  id: number;
  applicationId: number;
  name: string;
  role: string | null;
  email: string | null;
  linkedinUrl: string | null;
  notes: string | null;
  createdAt: string;
}

export interface InterviewDTO {
  id: number;
  applicationId: number;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  format: string;
  interviewer: string | null;
  meetingLink: string | null;
  status: string;
  prepNotes: string | null;
  feedbackNotes: string | null;
  createdAt: string;
}

export interface ActivityDTO {
  id: number;
  applicationId: number;
  type: string;
  message: string;
  createdAt: string;
}

export interface ApplicationDTO {
  id: number;
  company: string;
  role: string;
  stageId: string;
  position: number;
  workMode: "remote" | "hybrid" | "onsite" | string;
  location: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  priority: "high" | "medium" | "low" | string;
  jobUrl: string | null;
  source: string | null;
  resumeVersion: string | null;
  coverLetterVersion: string | null;
  tags: string[];
  description: string | null;
  notes: string | null;
  appliedAt: string | null;
  followUpAt: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  contacts: ContactDTO[];
  interviews: InterviewDTO[];
  activities: ActivityDTO[];
}

export const DEFAULT_STAGES: StageDTO[] = [
  { id: "wishlist", name: "Wishlist", color: "#64748b", position: 0, isTerminal: false },
  { id: "applied", name: "Applied", color: "#3b82f6", position: 1, isTerminal: false },
  { id: "screening", name: "Recruiter Screen", color: "#8b5cf6", position: 2, isTerminal: false },
  { id: "interview", name: "Technical / Onsite", color: "#f59e0b", position: 3, isTerminal: false },
  { id: "offer", name: "Offer", color: "#10b981", position: 4, isTerminal: true },
  { id: "rejected", name: "Rejected", color: "#ef4444", position: 5, isTerminal: true },
];

/** A chart segment the user clicked on the Analytics page, used to show its records. */
export interface AnalyticsDrillDown {
  kind: "stage" | "workMode" | "source" | "resumeVersion";
  /** Stage id, raw work mode ("remote" | "hybrid" | "onsite"), source label, or resume version. */
  value: string;
  /** Human-readable label shown in the page header. */
  label: string;
  color?: string;
}

/** Label used for applications that have no source recorded. */
export const UNKNOWN_SOURCE_LABEL = "Direct / Other";

/** Label used for applications that have no resume version recorded. */
export const UNSPECIFIED_RESUME_LABEL = "Unspecified";
