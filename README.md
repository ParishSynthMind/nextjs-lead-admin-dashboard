# Next.js Lead Admin Dashboard

A small admin screen for the sales team, built with Next.js (App Router, React, TypeScript). It sits on top of the lead inbox from [supabase-ai-lead-inbox](https://github.com/ParishSynthMind/supabase-ai-lead-inbox), where Claude scores every website lead as Hot, Warm or Cold. Here the team signs in, sees the leads sorted and filtered, reads Claude's reasoning and suggested next step, and marks each lead handled (or reopens it).

**Live demo:** https://nextjs-lead-admin-dashboard.vercel.app
Login: `demo@example.com` / `lead-demo-2026` (public on purpose; the demo runs on made-up data and your changes stay in your own browser).

![Lead list on the live Vercel deployment](media/leads-list-desktop.png)

| Lead detail after "Mark handled" | Phone layout |
|---|---|
| ![Lead detail](media/lead-detail-handled.png) | ![Mobile list](media/leads-list-mobile.png) |

## What it does

- **Sign in.** Email and password checked on the server against a scrypt hash held in an environment variable (no password in the code). A successful login sets an HMAC-signed, httpOnly session cookie that lasts 8 hours. Wrong details get one generic message, and login attempts are rate limited.
- **Lead list.** Open leads by default, newest first. Filter by status (open, handled, all, new, won, lost, spam), temperature and minimum score; search name, email, company and message; sort by date or score (unscored leads always last); 12 per page. Filters live in the URL, so a view can be bookmarked or shared.
- **Lead detail.** Claude's temperature, score, one-line reason and suggested next step, plus the original message and contact details. Leads the AI step could not score are flagged "Check by hand".
- **Mark handled / reopen**, from the list or the detail page. Handled sets the status to `contacted`; reopen puts it back to `classified` (or `new` if it was never scored).
- **Loading, empty and error states.** A skeleton while the list loads, a "no leads match" message with a way out, and a friendly error page with a retry button if the database does not answer (no technical detail shown to the user).
- **Works on a phone.** The list turns into stacked cards and buttons go full width.

## How the data flows

```mermaid
flowchart LR
    B[Browser] -->|page request + session cookie| P[proxy.ts<br/>redirects if not signed in]
    P --> S[Server components<br/>and server actions]
    S -->|DATA_SOURCE=demo| D[Demo adapter<br/>30 seeded leads<br/>+ per-visitor cookie]
    S -->|DATA_SOURCE=supabase| R[Supabase adapter<br/>PostgREST, service role key]
    R --> DB[(leads table<br/>from supabase-ai-lead-inbox)]
```

- All data access happens on the server. The browser never sees a database key. That matters here because the inbox's Row Level Security only lets the public key *insert* leads, so reading needs the service role key, which must stay server-side.
- The session is checked twice: `proxy.ts` sends anyone without a valid cookie to `/login`, and every page and server action checks it again itself.
- Both data sources implement the same small interface (`list`, `get`, `setStatus`) in `lib/repo/`. The filtering and sorting rules are written once for the demo adapter and mapped onto PostgREST query parameters for Supabase (`status=in.(...)`, `score=gte.N`, `or=(name.ilike...)`, `order=score.desc.nullslast`), with unit tests pinning both.
- Search text is cleaned of the characters that have meaning in a PostgREST filter, and ids are checked to be UUIDs before they go anywhere near the database.

## Demo vs real

| | Deployed demo (Vercel) | Supabase mode |
|---|---|---|
| Data | 30 made-up leads in `lib/seed.ts` (example.com addresses, drama-range phone numbers) | The real `leads` table from supabase-ai-lead-inbox |
| "Mark handled" | Stored in a cookie in your own browser, so one visitor can't change the demo for the next | Written to Postgres (`PATCH /rest/v1/leads`) |
| Tested | Live, on the public URL | On the local Supabase stack (Supabase CLI), not a hosted project |

The AI scores in the demo data were written to match the style of real Claude output from the lead inbox; they are not fresh Claude calls. This dashboard makes no AI calls itself: it shows what the inbox service stored.

## Run it

```bash
npm install
cp .env.example .env.local
npm run hash-password -- 'choose a password'   # paste the output into ADMIN_PASSWORD_HASH
openssl rand -base64 48                          # paste into SESSION_SECRET
npm run dev                                      # http://localhost:3000
```

### Against Supabase

```bash
# in supabase-ai-lead-inbox: supabase start && supabase db reset
# then here, with DATA_SOURCE=supabase, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local:
npm run seed:supabase   # loads the same 30 demo leads (upsert by id, safe to re-run)
npm run dev
```

For a hosted Supabase project, apply the inbox's migrations with `supabase db push` and use the project's URL and service role key.

### Deploy to Vercel

Import the repo in Vercel (or `vercel deploy --prod`) and set `DATA_SOURCE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` (and the two Supabase variables if using Supabase). `DEMO_LOGIN_HINT` is optional and shows a line under the login form. Runs on the free Hobby plan.

## Tests

```bash
npm run lint
npm run typecheck
npm test            # 43 unit and component tests (Vitest + React Testing Library)
npm run test:e2e    # Playwright: builds the app, starts it, runs on desktop Chrome and a Pixel 7 screen
```

- **Unit:** URL parsing (unknown or hostile values fall back to defaults), filters, search, score sort with unscored last, paging, the signed cookie (round trip, expiry, tampered payload, wrong secret, junk input), scrypt hashing, the rate limiter, the demo adapter (per-visitor isolation, cookie parsing), and the Supabase adapter with `fetch` mocked (exact PostgREST parameters, service key headers, Content-Range totals, PATCH body, non-UUID ids never sent, errors turned into a generic `DataSourceError`).
- **Component:** badges and score meter, the lead list (links, right button per state, "Check by hand" flag, empty state), the filter bar (URL pushed on change, search on Enter, controls reflect the URL) and the error state.
- **End to end:** no session goes to login; a wrong password is refused; then login, Hot filter, score sort, search, no-results state, open Maria's lead and read the AI reasoning, mark handled, check it left the open list and shows under Handled, reopen from the list, log out and confirm the session is gone. Each test run uses a fresh random password and session secret.

The same Playwright tests run against any deployed copy: `PLAYWRIGHT_BASE_URL=https://... E2E_EMAIL=... E2E_PASSWORD=... npm run test:e2e`.

GitHub Actions runs lint, types and unit tests, then the Playwright tests against a production build. No secrets needed.

## Tested live

On 3 November 2026 (Next.js 16.4.4, React 19, Node 26 locally):

- `npm test`: **43 of 43 passed**. `eslint` and `tsc` clean. `next build` succeeded.
- Playwright, demo data, local production build: **6 of 6 passed** (3 tests x desktop and mobile).
- Playwright, **Supabase mode** against the local Supabase stack (Supabase CLI 2.122.0, the inbox's three migrations, 30 seeded leads): **6 of 6 passed**. Checked in the database afterwards that the lead's `updated_at` had changed, so the mark-handled and reopen clicks really wrote to Postgres. Searches containing dots, hyphens and apostrophes were also run straight against PostgREST.
- Error state, checked by hand: with `SUPABASE_URL` pointed at a closed port, signing in showed "Could not load leads" with a retry button and no address or error detail on screen.
- **Deployed to Vercel** (Hobby plan): `/api/health` 200, `/leads` without a session redirects to `/login`. The same Playwright suite run against the live URL: **6 of 6 passed** on desktop and mobile. The screenshots above are from that live site (the Supabase-mode list is in `media/supabase-mode-list.png`).

## Honest limitations

- **The deployed demo uses seeded data, not a live Supabase project.** The Supabase adapter was tested end to end against the local Supabase stack only; a hosted Supabase project needs an account that was not created for this build.
- **One admin login**, set by environment variables. For a real team, swap it for Supabase Auth (named users, password reset) plus a role-based read policy; the session and proxy code are the parts that would change.
- **The login rate limiter is in memory**, so on Vercel it is per server instance. Fine to slow down guessing on a demo; for production use Vercel's firewall rules or a shared store such as Upstash Redis.
- The demo adapter's changes live in a cookie, so they reset if you clear cookies or use another browser. That is deliberate for a public demo.
- No CSRF token beyond what Next.js server actions already do (they only accept same-origin POSTs) and the `SameSite=Lax` cookie.
- It is a small admin screen, not a full CRM: no notes, assignment, or editing of lead details.

## Stack

Next.js 16 (App Router, server components, server actions, proxy) · React 19 · TypeScript · Supabase / PostgREST · Vitest · React Testing Library · Playwright · ESLint · GitHub Actions · Vercel

## Licence

MIT
