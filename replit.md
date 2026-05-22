# Aliph Lead Command Center (LCC)

A mobile-savvy, full-stack founder-led sales cockpit for Aliph, a Saudi AI company. Dark executive dashboard with emerald/cyan accents, role-based access, 13-stage lead pipeline, follow-up system, meeting notes, activity timeline, and reminders.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/aliph-lcc run dev` — run the web frontend (proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run typecheck:libs` — build composite lib declarations (run before artifact typechecks)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session signing

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter routing, TanStack Query, Tailwind CSS, Framer Motion, Recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle ORM table definitions
- `lib/api-zod/src/generated/` — generated Zod schemas (do not edit)
- `lib/api-client-react/src/generated/` — generated TanStack Query hooks (do not edit)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/` — auth, activity logging, warnings helpers
- `artifacts/aliph-lcc/src/pages/` — React pages
- `artifacts/aliph-lcc/src/components/` — shared React components

## Architecture decisions

- Auth uses SHA256 hash with salt `aliph_salt_2024`, sessions stored in `sessions` table, token sent via cookie (`session_token`) AND Bearer header for flexibility
- Zod schemas use `zod.coerce.date()` for date fields, but DB columns are `text` — routes must convert Date objects to ISO strings (`toISOString().split("T")[0]`) before DB writes
- The `.dark` CSS class on `<html>` is forced by `ThemeProvider defaultTheme="dark"` — the `:root` block is the light fallback, `.dark` block is what's actually rendered
- All leads/meetings/activities are soft-read (no cascade delete) to preserve history
- Role hierarchy: `admin` > `partner` > `viewer` — admin-only for user/delete operations

## Product

- **Login** — email/password auth, role-based
- **Dashboard** — pipeline KPIs, hot leads, overdue follow-ups, proposals waiting
- **Today's Command Center** — recommended actions ordered by urgency
- **Leads** — full list with search, priority badges, temperature dots
- **Lead Detail** — full profile, meeting notes, activity timeline, commitments, quick-outcome actions
- **Pipeline Board** — kanban by stage
- **Follow-ups** — filtered view of leads needing follow-up
- **Reminders** — personal reminders with snooze/dismiss
- **Reports** — pipeline charts (Recharts)
- **Team** — admin-only user management

## Seed accounts

| Email | Password | Role |
|---|---|---|
| admin@aliph.ai | admin123 | admin |
| faisal@aliph.ai | partner123 | partner |
| sarah@aliph.ai | partner123 | partner |
| viewer@aliph.ai | viewer123 | viewer |

## Pipeline stages

Active: New Contact → First Conversation Done → Qualified → Need Discovery Meeting → Solution Fit Identified → Meeting Confirmed → Proposal/Demo Needed → Proposal Sent → Follow-up Required → Negotiation/Decision

Terminal: Converted, Long-Term Nurture, Not Relevant/Closed

## User preferences

- Dark navy executive aesthetic, emerald (#10b981) primary, cyan (#0ea5e9) accent
- All dates stored as text (YYYY-MM-DD) in the DB
- Activity log auto-created on stage changes, owner changes, priority changes

## Gotchas

- Always run `pnpm run typecheck:libs` before running per-artifact typechecks — libs must be built first
- Date coercion: Zod parses incoming date strings as `Date` objects; always convert to `.toISOString().split("T")[0]` before DB writes for `text` date columns
- `stageUpdatedAt` has `defaultNow()` in the schema — omit it from inserts and rely on the DB default; set it explicitly only on stage-change updates

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
