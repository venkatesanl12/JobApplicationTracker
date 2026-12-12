"use client";

import React, { useState } from "react";
import { Download, Upload } from "lucide-react";
import { applicationsToCsv, parseApplicationsCsv } from "@/lib/csv";
import type { ApplicationDTO } from "@/lib/types";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

interface CsvDialogProps {
  open: boolean;
  applications: ApplicationDTO[];
  onClose: () => void;
  onImported: () => Promise<void>;
}

export function CsvDialog({
  open,
  applications,
  onClose,
  onImported,
}: CsvDialogProps) {
  const [importing, setImporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  function handleExportCsv() {
    const csv = applicationsToCsv(applications);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `job-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadTemplate() {
    const sample = [
      "company,role,stageId,workMode,location,salaryMin,salaryMax,priority,source,resumeVersion,tags,notes",
      "Notion,Staff Product Engineer,applied,hybrid,San Francisco CA,205000,245000,high,Referral,Fullstack_v4.pdf,Design Systems; TypeScript,Referred by former teammate",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "job-tracker-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseApplicationsCsv(text);
      if (parsed.length === 0) {
        setStatusMsg("No valid rows found. Ensure 'company' and 'role' columns exist.");
        return;
      }
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: parsed }),
      });
      if (res.ok) {
        const data = await res.json();
        setStatusMsg(`Successfully imported ${data.importedCount} applications.`);
        await onImported();
      } else {
        const err = await res.json();
        setStatusMsg(err.error || "Import failed");
      }
    } finally {
      setImporting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Import & Export Applications</DialogTitle>
          <DialogDescription>
            Back up your entire job search pipeline as CSV or bulk-import roles from a spreadsheet.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-muted/35 p-4">
            <h4 className="text-sm font-semibold">Export Current Pipeline</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Download all {applications.length} tracked applications including compensation, resume versions, and notes.
            </p>
            <Button className="mt-3" variant="outline" onClick={handleExportCsv}>
              <Download className="h-4 w-4" />
              Export CSV ({applications.length} rows)
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-muted/35 p-4">
            <h4 className="text-sm font-semibold">Import from CSV</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Upload a CSV file containing at least <code className="text-foreground">company</code> and{" "}
              <code className="text-foreground">role</code> columns.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                <Upload className="h-4 w-4" />
                {importing ? "Importing..." : "Choose CSV File"}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => void handleFileUpload(e)}
                  disabled={importing}
                />
              </label>
              <Button variant="ghost" size="sm" onClick={handleDownloadTemplate}>
                Download Template
              </Button>
            </div>
            {statusMsg && (
              <p className="mt-2.5 text-xs font-medium text-emerald-400">{statusMsg}</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
