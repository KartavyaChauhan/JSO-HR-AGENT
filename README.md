# JSO HR Consultation Monitoring Agent

AI agent for the JSO platform that monitors HR consultations and analyzes **conversation tone**, **professionalism**, and **candidate engagement**. Built for the Agentic JSO Phase-2 assignment (Part B).

## Stack

- **Next.js** (App Router), **React**, **TypeScript**
- **Google Gemini API** (tone / professionalism / engagement analysis)
- **Supabase** (storage for analysis results; no transcripts stored for privacy)
- **Tailwind CSS**

## Setup

### 1. Install and env

```bash
npm install
```

Copy `.env.example` to `.env.local` and set:

- `GEMINI_API_KEY` – from [Google AI Studio](https://aistudio.google.com/app/apikey) (see below for a key with quota)
- `GEMINI_MODEL` – (optional) model ID; default `gemini-2.0-flash-lite`. If 404, try `gemini-2.5-flash`
- `NEXT_PUBLIC_SUPABASE_URL` – Supabase project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` – Supabase anon/publishable key

**Getting a Gemini API key with quota (real AI analysis):**

1. Open **[Google AI Studio → API keys](https://aistudio.google.com/app/apikey)** and sign in with your Google account.
2. Click **Create API key** and choose or create a Google Cloud project (no billing required for free tier).
3. Copy the new key and set `GEMINI_API_KEY=` in `.env.local`. Restart the dev server.
4. If you see **429 "quota exceeded"** or **"limit: 0"**: that key has no free-tier quota. Create a **new** API key (e.g. in a new project) or try another Google account. Free tier typically gives limited requests per minute and per day per model.
5. Rate limits: [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits).

### 2. Supabase table

Create the analyses table (no transcript/PII stored). In **Supabase → SQL Editor**, run:

```sql
-- See supabase/migrations/001_consultation_analyses.sql for full script.
create table if not exists public.consultation_analyses (
  id uuid primary key default gen_random_uuid(),
  tone text not null default 'neutral',
  professionalism_score smallint not null default 0 check (professionalism_score >= 0 and professionalism_score <= 10),
  engagement_score smallint not null default 0 check (engagement_score >= 0 and engagement_score <= 10),
  summary text,
  suggestions text[],
  red_flags text[],
  created_at timestamptz not null default now()
);
```

If you use RLS, add policies so the app can `SELECT` and `INSERT` (e.g. for anon or your auth role).

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Usage

- **Home** – Paste a consultation transcript, optionally check “Save to dashboard”, then click **Run analysis**. Result is shown as JSON (tone, professionalismScore, engagementScore, summary, suggestions, redFlags).
- **Dashboard** (`/dashboard`) – Lists recent analyses from Supabase (tone, professionalism, engagement, summary, date). Empty until analyses are run with “Save to dashboard” and the table exists.

## Security and privacy

- **No transcripts stored** – Only analysis outputs are saved (Part C – Customers).
- **Input validation** – Transcript max length 50,000 characters.
- **Secrets** – `GEMINI_API_KEY` only in server env; never exposed to the client.
- **Errors** – Full transcript is not logged.

## Testing before submission

1. **Build**
   ```bash
   npm run build
   ```
   Fix any TypeScript or build errors.

2. **Manual test**
   - Start dev: `npm run dev`.
   - Open `/`, paste the sample transcript (or your own), click **Run analysis**. Confirm JSON result with `tone`, `professionalismScore`, `engagementScore`, `summary`, `suggestions`, `redFlags`.
   - Check **Save to dashboard**, run again. Open `/dashboard` and confirm the new row appears.
   - If Supabase is not configured, dashboard can show an error and empty table; analysis still works and returns JSON.

3. **Deploy (optional)**  
   Deploy to Vercel, set the same env vars in the project settings, then run the same flow on the live URL.

## Project structure

```
app/
  api/analyze/route.ts   # POST: transcript → Gemini → JSON (optional save to Supabase)
  dashboard/page.tsx     # HR dashboard: list of analyses from Supabase
  layout.tsx
  page.tsx               # Landing: transcript input + Run analysis + link to dashboard
lib/
  prompts.ts             # System prompt for Gemini (strict JSON)
  supabase.ts            # Supabase client and types
supabase/migrations/
  001_consultation_analyses.sql
```

## Assignment alignment

- **Part B** – HR Consultation Monitoring Agent: analyzes conversation tone, professionalism, and candidate engagement; dashboard shows results.
- **Part C** – No storage of transcripts; only aggregated analysis; env-based secrets; input limits.
