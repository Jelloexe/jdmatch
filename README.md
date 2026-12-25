# JDMatch — AI Resume & Job-Description Matcher

A production-grade full-stack web application for ATS resume gap analysis, weighted match scoring, and zero-fabrication STAR/XYZ bullet-point rewrites.

## Architecture & Tech Stack
- **Frontend:** Next.js 16 (App Router, Partial Prerendering), TypeScript, Tailwind CSS v4, Lucide Icons
- **Document Parsing:** `unpdf` (PDF) & `mammoth` (DOCX) with magic-byte verification, 5 MB / 6-page limits, and scanned-PDF detection
- **AI / Evaluation Engine:** Vercel AI SDK (`generateText` + `Output.object` + `embedMany`) supporting Gemini (`gemini-2.5-flash`) or OpenAI (`gpt-4o-mini`), blended with deterministic ATS heuristics and server-side score aggregation
- **Database & Storage:** Neon PostgreSQL (`pgvector`) + Drizzle ORM + Cloudflare R2 (S3-compatible)
- **Rate Limiting:** Upstash Redis sliding-window rate limiter (with in-memory fallback)

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set at least one AI key (`GEMINI_API_KEY` or `OPENAI_API_KEY`).
   - *Stateless preview mode:* Works immediately with only an AI key.
   - *Full persistence mode:* Add `DATABASE_URL` (Neon Postgres with `CREATE EXTENSION IF NOT EXISTS vector;`), run `npm run db:migrate`, and optionally configure Cloudflare R2 and Upstash Redis.

3. **Run the dev server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Scripts
- `npm run dev` — Start local development server
- `npm run test` — Run Vitest unit tests (ATS heuristics, security guards, scoring, rate limiting)
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm run db:generate` / `npm run db:migrate` — Generate & apply Drizzle SQL migrations
- `npm run build` — Production build

## Production Deployment (Vercel)
1. Provision a **Neon PostgreSQL** database and enable `vector` (`CREATE EXTENSION IF NOT EXISTS vector;`).
2. Run `npm run db:migrate` against your production `DATABASE_URL`.
3. Provision an **Upstash Redis** database and a private **Cloudflare R2** bucket (optional).
4. Add all variables from `.env.example` in Vercel Project Settings and deploy.
