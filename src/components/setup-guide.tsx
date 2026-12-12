"use client";

import React from "react";
import { Database, Rocket, Terminal } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

export function SetupGuide({ errorMessage }: { errorMessage?: string }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-12">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <Database className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">CareerFlow Setup Required</h1>
          <p className="text-sm text-muted-foreground">
            Connect PostgreSQL locally or via Vercel Marketplace to launch your Job Application Tracker.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-300">
          <strong>Status:</strong> {errorMessage}
        </div>
      )}

      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Terminal className="h-4 w-4 text-primary" />
              Option 1: Local PostgreSQL (.env.local)
            </CardTitle>
            <CardDescription>
              Run PostgreSQL 18 or Docker locally and push the Drizzle schema.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs font-mono text-muted-foreground">
            <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-foreground">
{`cp .env.example .env.local
# Add DATABASE_URL="postgresql://postgres:postgres@localhost:5432/job_tracker"
npm run db:push
npm run db:seed
npm run dev`}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Rocket className="h-4 w-4 text-emerald-400" />
              Option 2: Vercel Marketplace Neon Postgres (Local + Production)
            </CardTitle>
            <CardDescription>
              Provision a serverless Postgres database on Vercel and pull env vars locally.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs font-mono text-muted-foreground">
            <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-foreground">
{`vercel link
vercel integration add neon
vercel env pull .env.local --yes
npm run db:push
npm run dev`}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
