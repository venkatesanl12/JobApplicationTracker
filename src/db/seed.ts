import { count } from "drizzle-orm";
import { getDb } from "./index";
import { stages, applications, contacts, interviews, activities } from "./schema";
import { DEFAULT_STAGES } from "../lib/types";

export async function ensureSeedData() {
  const db = getDb();

  const existingStages = await db.select({ value: count() }).from(stages);
  if ((existingStages[0]?.value ?? 0) === 0) {
    await db
      .insert(stages)
      .values(
        DEFAULT_STAGES.map((s) => ({
          id: s.id,
          name: s.name,
          color: s.color,
          position: s.position,
          isTerminal: s.isTerminal,
        }))
      )
      .onConflictDoNothing();
  }

  const existingApps = await db.select({ value: count() }).from(applications);
  if ((existingApps[0]?.value ?? 0) > 0) {
    return { seeded: false };
  }

  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400_000);
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 86400_000);

  const insertedApps = await db
    .insert(applications)
    .values([
      {
        company: "Vercel",
        role: "Senior Full-Stack Engineer",
        stageId: "interview",
        position: 0,
        workMode: "remote",
        location: "Remote (US)",
        salaryMin: 195000,
        salaryMax: 235000,
        salaryCurrency: "USD",
        priority: "high",
        jobUrl: "https://vercel.com/careers",
        source: "Referral",
        resumeVersion: "Fullstack_Platform_v4.pdf",
        coverLetterVersion: "Vercel_DX_Cover.pdf",
        tags: ["Dream Role", "Next.js", "DX"],
        description: "Build developer workflows, observability dashboards, and edge platform tooling.",
        notes: "Focus on Next.js App Router performance, caching, and distributed tracing.",
        appliedAt: daysAgo(11),
        followUpAt: daysFromNow(1),
      },
      {
        company: "Stripe",
        role: "Staff Product Engineer",
        stageId: "screening",
        position: 0,
        workMode: "hybrid",
        location: "San Francisco, CA",
        salaryMin: 210000,
        salaryMax: 255000,
        salaryCurrency: "USD",
        priority: "high",
        jobUrl: "https://stripe.com/jobs",
        source: "Company Site",
        resumeVersion: "Fullstack_Platform_v4.pdf",
        coverLetterVersion: "Stripe_Billing_Cover.pdf",
        tags: ["Fintech", "API Design"],
        description: "Lead checkout and billing dashboard architecture for enterprise merchants.",
        notes: "Prepare examples of idempotent APIs and reliability metrics.",
        appliedAt: daysAgo(7),
        followUpAt: daysAgo(1), // overdue follow-up example!
      },
      {
        company: "Linear",
        role: "Product Engineer",
        stageId: "applied",
        position: 0,
        workMode: "remote",
        location: "Remote",
        salaryMin: 180000,
        salaryMax: 215000,
        salaryCurrency: "USD",
        priority: "high",
        jobUrl: "https://linear.app/careers",
        source: "LinkedIn",
        resumeVersion: "Product_UI_v3.pdf",
        coverLetterVersion: "Linear_Craft_Note.pdf",
        tags: ["Craft", "Realtime", "TypeScript"],
        description: "High-craft web interfaces, keyboard-first workflows, and sync engine features.",
        notes: "Highlight optimistic updates and drag-and-drop architecture.",
        appliedAt: daysAgo(4),
        followUpAt: daysFromNow(3),
      },
      {
        company: "Anthropic",
        role: "Frontend Systems Engineer",
        stageId: "offer",
        position: 0,
        workMode: "hybrid",
        location: "San Francisco, CA",
        salaryMin: 225000,
        salaryMax: 265000,
        salaryCurrency: "USD",
        priority: "high",
        jobUrl: "https://anthropic.com/careers",
        source: "Referral",
        resumeVersion: "AI_Frontend_v5.pdf",
        coverLetterVersion: "Anthropic_Eval_UI.pdf",
        tags: ["AI", "Streaming UI", "Offer"],
        description: "Architect streaming evaluation tools and developer console interfaces.",
        notes: "Compare equity vesting schedule and start date flexibility.",
        appliedAt: daysAgo(21),
        followUpAt: daysFromNow(2),
      },
      {
        company: "Datadog",
        role: "Senior UI Platform Engineer",
        stageId: "applied",
        position: 1,
        workMode: "hybrid",
        location: "New York, NY",
        salaryMin: 185000,
        salaryMax: 220000,
        salaryCurrency: "USD",
        priority: "medium",
        jobUrl: "https://careers.datadoghq.com",
        source: "LinkedIn",
        resumeVersion: "Fullstack_Platform_v4.pdf",
        tags: ["Observability", "Charts"],
        description: "High-density data visualizations and query builder performance.",
        appliedAt: daysAgo(6),
        followUpAt: daysFromNow(5),
      },
      {
        company: "Figma",
        role: "Software Engineer, Design Systems",
        stageId: "wishlist",
        position: 0,
        workMode: "hybrid",
        location: "San Francisco, CA",
        salaryMin: 190000,
        salaryMax: 230000,
        salaryCurrency: "USD",
        priority: "medium",
        jobUrl: "https://figma.com/careers",
        source: "Wellfound",
        resumeVersion: "Product_UI_v3.pdf",
        tags: ["Design Systems", "Canvas"],
        description: "Build accessible primitives and token pipelines across Figma web.",
        notes: "Need to tailor cover letter with component library case study.",
      },
      {
        company: "Airbnb",
        role: "Senior Frontend Engineer",
        stageId: "rejected",
        position: 0,
        workMode: "remote",
        location: "Remote (US)",
        salaryMin: 185000,
        salaryMax: 220000,
        salaryCurrency: "USD",
        priority: "low",
        jobUrl: "https://careers.airbnb.com",
        source: "Company Site",
        resumeVersion: "Product_UI_v3.pdf",
        tags: ["Consumer", "React"],
        description: "Search & booking flow performance optimization.",
        notes: "Rejected after hiring freeze on team; keep in touch with recruiter.",
        appliedAt: daysAgo(18),
      },
    ])
    .returning();

  const vercelApp = insertedApps.find((a) => a.company === "Vercel");
  const stripeApp = insertedApps.find((a) => a.company === "Stripe");
  const anthropicApp = insertedApps.find((a) => a.company === "Anthropic");

  if (vercelApp) {
    await db.insert(contacts).values({
      applicationId: vercelApp.id,
      name: "Maya Lin",
      role: "Senior Technical Recruiter",
      email: "maya.lin@example.com",
      linkedinUrl: "https://linkedin.com/in/example",
      notes: "Very responsive; prefers morning updates.",
    });

    await db.insert(interviews).values([
      {
        applicationId: vercelApp.id,
        title: "Recruiter Discovery Call",
        scheduledAt: daysAgo(6),
        durationMinutes: 30,
        format: "phone",
        interviewer: "Maya Lin",
        status: "completed",
        prepNotes: "Walk through Next.js & observability experience.",
        feedbackNotes: "Strong culture and architecture match. Advanced to technical.",
      },
      {
        applicationId: vercelApp.id,
        title: "Architecture & Live Coding",
        scheduledAt: daysFromNow(2),
        durationMinutes: 60,
        format: "video",
        interviewer: "Jordan Patel (Staff Engineer)",
        meetingLink: "https://meet.example.com/vercel-arch",
        status: "scheduled",
        prepNotes: "Review streaming SSR, caching headers, and Drizzle query optimization.",
      },
    ]);
  }

  if (stripeApp) {
    await db.insert(contacts).values({
      applicationId: stripeApp.id,
      name: "Alex Rivera",
      role: "Engineering Recruiter",
      email: "alex.r@example.com",
      notes: "Send availability for technical screen.",
    });

    await db.insert(interviews).values({
      applicationId: stripeApp.id,
      title: "Hiring Manager Intro",
      scheduledAt: daysFromNow(4),
      durationMinutes: 45,
      format: "video",
      interviewer: "Elena Rostova",
      meetingLink: "https://meet.example.com/stripe-hm",
      status: "scheduled",
      prepNotes: "Prepare payments dashboard latency case study.",
    });
  }

  if (anthropicApp) {
    await db.insert(interviews).values({
      applicationId: anthropicApp.id,
      title: "Final Executive & Offer Review",
      scheduledAt: daysAgo(2),
      durationMinutes: 45,
      format: "video",
      interviewer: "Samir Kapoor",
      status: "completed",
      feedbackNotes: "Verbal offer extended; written package received.",
    });
  }

  await db.insert(activities).values(
    insertedApps.map((app) => ({
      applicationId: app.id,
      type: "created",
      message: `Added ${app.role} at ${app.company} to pipeline`,
    }))
  );

  return { seeded: true, count: insertedApps.length };
}

// Allow running directly via `npm run db:seed`
if (require.main === module) {
  ensureSeedData()
    .then((res) => {
      console.log("Seed result:", res);
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
