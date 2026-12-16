# CLAUDE.md

@AGENTS.md

## What this repo is

The **NEW** microdegree.work site (Astro 7, Tailwind 3, a little React). It is one half of an A/B test.
The **OLD** site is a separate repo: `D:\Projects\MainWebsite-2026` (Create React App, Netlify). Do not confuse them.

| | OLD site `D:\Projects\MainWebsite-2026` | NEW site (this repo) |
|---|---|---|
| Stack | CRA / React 18, `react-scripts` | Astro 7, `npm run dev` / `npm run build` -> `dist/` |
| Hosted | Netlify, owns the `microdegree.work` domain | Separate Netlify site (`*.netlify.app`), `noindex` header |
| Env vars | `REACT_APP_SUPABASE_URL/ANON_KEY` | `PUBLIC_SUPABASE_URL/ANON_KEY` |
| Supabase writes | `src/api/supabase.js` wrapper (`supabase.from(t).insert`) | `src/scripts/leads.ts` `insertRow()` (plain fetch to `/rest/v1/<table>`) |
| Group helper | `getAbGroup()` in `src/utils/utm.js` ("" if none) | `getGroup()` / `getVariant()` in `src/scripts/variant.ts` (never empty) |

## How the traffic split works

- The live splitter is the **Netlify edge function in the OLD repo**: `MainWebsite-2026/netlify/edge-functions/ab-split.ts`.
  It runs on `microdegree.work`, and proxies the "new" bucket to this site (`AB_NEW_ORIGIN`).
  Env vars: `AB_ENABLED` ("true" or it is a kill switch), `AB_PERCENT`, `AB_NEW_ORIGIN`.
- `cloudflare-worker/` here is the original version of the same logic (the edge function says it is a port of it).
  Treat it as reference/legacy unless the user says Cloudflare is in use. Do not describe Cloudflare as the live splitter.
- The splitter injects `<script>` into every HTML page: `window.md_variant` ('new'|'old' = which site served the page)
  and `window.md_group` ('new'|'old' = the sticky bucket, also known on pinned pages like /blog and ad landing pages).
  Cookies: `md_bucket` (0-99), `md_variant` (QA override: `?md_variant=new|old|reset`).
- **Report on `md_group`, not `md_variant`.** NULL `md_group` on a lead row = it came from a form that does not send it.
- Pinned to the old site (never new): /blog /learning /e-learning /tech-courses /_lp /cloudprograms /genaiprograms
  /cloudcertification /genaicertification /agentic-ai-programs /aws-cloud-devops /whiteboard. Bots always get old.
- A 404/5xx from this site => the edge function serves the old site instead.

## Lead capture (this repo)

- Everything that writes to Supabase goes through `insertRow(table, row)` in `src/scripts/leads.ts`.
  It adds `md_variant` + `md_group` (and callers add `utm_*`). If a column is missing it retries without them: **a lead must never be lost for attribution.**
- Forms: `Enquiry.astro` (career_mentor), `Modals.astro` (free_consultation, download_curriculum), `src/scripts/lead-form.ts`
  (`<form data-lead-form data-table=...>` for google_adpage, demo_cloud, demo_devops, demo_genai).
- Tally popups pass `utm_*`, `md_variant`, `md_group` as hidden fields (`openTallyPopup`). The Tally forms need hidden fields with those exact names.
- Tables: google_adpage, demo_cloud, demo_devops, demo_genai, career_mentor, free_consultation, download_curriculum.
  Columns `md_group` (text, nullable) and `md_variant` (text, default 'old') come from `supabase-md-group.sql` / `supabase-md-variant.sql`.
  Rows with no `md_variant` are old-site rows by design.
- `src/scripts/tracker.ts` batches events to Supabase RPC `track_batch` and also sends `md_variant`/`md_group`.

## Gotchas

- `home.ts` reserves some class names/attributes on HomeLayout pages (`in`, `data-yt`, ...). Do not reuse them.
- `public/_redirects` holds the proxies (/blog, /learning, ...); there is no SPA catch-all, unknown URLs hit `404.astro`.
- Static pages with their own scripts (e.g. `public/7th-anniversary-sale/`) must be checked separately when changing attribution.

## Working rules

- PII: never read, print or log phone numbers, emails or names from leads. Counts and field names only.
- After any UI change, screenshot desktop, tablet and phone and check centring/gaps before saying it is done.
- Do not touch the edge function or the Tally setup unless the user asks.
- Edits to the OLD repo only after the user approves a shown diff.
