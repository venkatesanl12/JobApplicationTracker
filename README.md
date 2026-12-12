# CareerFlow — Job Application Tracker

A full-stack **Job Application Tracker** with a drag-and-drop **Kanban status board**, **analytics charts**, **sortable table view**, **interview & follow-up scheduler**, **resume version tracking**, and **CSV import/export**, built for both **local development** and **Vercel deployment**.

## Tech Stack
- **Web UI**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `@dnd-kit`, `Recharts`, `lucide-react`
- **Back End**: Next.js Route Handlers (`src/app/api/*`) + `@vercel/functions` Custom Metrics
- **Database**: PostgreSQL + Drizzle ORM (`@neondatabase/serverless` for Neon on Vercel, `pg` Pool for local PostgreSQL)

---

## Local Development Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure PostgreSQL**
   Copy `.env.example` to `.env.local` and set `DATABASE_URL`:
   ```bash
   cp .env.example .env.local
   ```
   - **Using local PostgreSQL 18 / Docker**:
     ```env
     DATABASE_URL="postgresql://postgres:postgres@localhost:5432/job_tracker"
     ```
   - **Using Neon Postgres (free cloud DB)**:
     ```env
     DATABASE_URL="postgresql://user:password@ep-example.us-east-2.aws.neon.tech/neondb?sslmode=require"
     ```

3. **Push schema & seed sample applications**
   ```bash
   npm run db:push
   npm run db:seed
   ```
   *(The app also auto-seeds sample stages and applications on first load if the tables are empty.)*

4. **Start the local dev server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Deploying to Vercel

1. **Connect a PostgreSQL database via Vercel Marketplace (Neon recommended)**
   ```bash
   npm i -g vercel
   vercel link
   vercel integration add neon
   vercel env pull .env.local --yes
   ```
2. **Push the schema to your Vercel Postgres / Neon database**
   ```bash
   npm run db:push
   ```
3. **Deploy to Vercel**
   ```bash
   vercel --prod
   ```
