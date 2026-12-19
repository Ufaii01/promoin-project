# Promoin

**Promoin** is an AI-powered promo aggregator. It collects deals from many brands (food, drinks, fashion, accessories, furniture) into one place, so users don't have to check every brand's Instagram one by one.

AI reads official brand posts on Instagram and brand websites and turns them into structured promo cards with prices, validity dates, payment methods and terms. Users can filter promos, ask questions in plain language, compare deals side by side, save promos to a calendar, get reminded by notification and email, and report promos that turn out to be wrong.

> Status: **Phase 1 (backend MVP) in progress.** AI ingest and Ask AI are planned for phases 2–3. The full product requirements are in [`docs/PRD.md`](docs/PRD.md) (Indonesian).

---

## Features

| Feature | Description | Phase |
| --- | --- | --- |
| Promo catalog | Browse active promos with filters (category, payment method, valid date, promo type), sorting and search | 1 |
| Promo detail | Full terms, valid days and hours, branches, price calculator, link to the original post | 1 |
| Brand page | Brand profile, active promos, promo history, nearby branches | 1 |
| Compare | Compare 2–4 promos for N people; the cheapest one is highlighted | 1 |
| Save & calendar | Save promos with the bell button; see them in a monthly or timeline calendar | 1 |
| Brand reminder | Follow a brand and get notified when it posts a new promo | 1 |
| Accounts | Sign up and sign in with email + password or with Google; the same email links both | 1 |
| Notifications & email | In-app notifications, also sent by email: important ones right away, the rest in one daily digest | 1 |
| Reports | Users report a wrong promo with a reason and optional details, and get the admin's answer by email and notification | 1 |
| Admin | AI review queue, report handling, promos, brands and branches | 1 |
| AI ingest | Pull posts from the Instagram Business Discovery API and brand websites; Gemini extracts promo data with a confidence score | 2 |
| Ask AI | Natural-language questions are turned into filters and answered from the database only | 3 |

## How promos get published

Admins don't approve every promo by hand.

1. Gemini extracts a promo and gives it a **confidence score** (0–100).
2. **≥ 80%** (configurable with `AI_CONFIDENCE_THRESHOLD`): published automatically.
3. **< 80%**: saved as `DRAFT` with the fields the AI was unsure about. It appears in the admin **AI review** queue, where an admin can publish, edit or reject it.
4. Mistakes that slip through are caught by **user reports**.

## Report flow

1. On the promo detail page, a user taps **Report this promo**, picks one reason and can add details:
   - Not matching the original post
   - No longer valid
   - Cannot be used in store
   - Wrong price, date or terms
   - Other
2. The admin gets an **email** and the report appears under **New** in the admin panel.
3. In the report detail, the admin checks the promo and picks a cause:
   - **Not a system error:** the admin writes an explanation for the user.
   - **System error:** the admin either **fixes the promo data** (it stays live) or **removes the promo** (status `REMOVED`).
4. The admin presses **Solve**. Then:
   - The reporter (and, optionally, other users who reported the same promo) receives the admin's comment by email and notification.
   - Fixed promo: everyone who saved it is notified.
   - Removed promo: everyone who saved it and everyone who follows the brand is notified, and it disappears from their calendars.

## Tech stack

- **Runtime:** Node.js ≥ 20.19, TypeScript (ESM), `tsx`
- **Framework:** Express 5
- **Database:** PostgreSQL on Supabase
- **ORM:** Prisma 7 (`prisma-client` generator + `@prisma/adapter-pg`)
- **Auth:** JWT, hashed passwords, Google sign-in (OAuth ID token)
- **Email:** any transactional email provider (e.g. Resend or SMTP)
- **Scheduled jobs:** `node-cron`
- **AI (phase 2–3):** Google Gemini
- **Optional:** Docker for local Postgres and deployment

## Architecture

```
(phase 2) Instagram API / website crawler
          │
          ▼
       Gemini ──► confidence score ──┬─ ≥ 80% ──► PUBLISHED
                                     └─ < 80% ──► DRAFT ──► admin AI review

Web (desktop & mobile) ──► Express API ──► Prisma ──► Supabase (PostgreSQL)
                             │
                             ├─ Google sign-in
                             ├─ Email (users & admin)
                             └─ (phase 3) Gemini for Ask AI
```

Every request goes through **routes → controller → service → repository**:

| Layer | Responsibility |
| --- | --- |
| `*.routes.ts` | URLs, HTTP methods and middleware only |
| `*.controller.ts` | Read and validate the request, call the service, send the response |
| `*.service.ts` | Business rules: existence checks, ownership, price calculation, notifications, emails |
| `*.repository.ts` | The only place that talks to Prisma |

## Project structure

```
promoin-backend/
├── docs/
│   └── PRD.md                  product requirements (Indonesian)
├── prisma/
│   └── schema.prisma
├── src/
│   ├── app.ts                  Express app, middleware, router, error handler
│   ├── server.ts               loads .env and starts the server
│   ├── routes.ts               mounts every module (public, /me, /admin)
│   ├── lib/prisma.ts           Prisma client with the pg adapter
│   ├── generated/prisma/       created by `prisma generate` (not committed)
│   ├── jobs/
│   │   └── notification.jobs.ts  reminders and the daily email digest
│   ├── common/
│   │   ├── errors/             HttpError and helpers (notFound, conflict, ...)
│   │   ├── middlewares/        requireAuth, requireAdmin, error handlers
│   │   ├── types/              pagination, auth user, Express request typing
│   │   └── utils/              request parsing helpers, currentUser
│   └── modules/
│       ├── health/  category/  payment-method/  promo/  compare/
│       ├── brand/   branch/    auth/            user/   saved-promo/
│       ├── calendar/  brand-reminder/  notification/  vote/  report/
│       └── review/  email/
├── .env.example
└── README.md
```

Implementation status per feature is tracked in [`../BACKLOG.md`](../BACKLOG.md). Endpoints that are not built yet are registered in `src/routes.ts` and return **501 Not Implemented** (behind `requireAuth` / `requireAdmin` where needed).

## Getting started

### Prerequisites

- Node.js 20.19 or newer
- A Supabase project (or a local PostgreSQL database)
- A Google Cloud OAuth client ID (for Google sign-in)
- An email provider API key (for notifications)

### 1. Install

```bash
git clone https://github.com/<your-username>/promoin-backend.git
cd promoin-backend
npm install
```

For a local database, start the `db` service from the root `docker-compose.yml` (Postgres on port 5433) and point `DATABASE_URL`, `DIRECT_URL` and `TEST_DATABASE_URL` at it.

### 2. Environment variables

Copy `.env.example` to `.env` and fill it in.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Supabase transaction pooler (port 6543, `?pgbouncer=true`), used by the app |
| `DIRECT_URL` | Supabase session pooler (port 5432), used by Prisma migrations |
| `JWT_SECRET` | Signs login tokens |
| `PORT` | Server port, default 3000 |
| `GOOGLE_CLIENT_ID` | Verifies Google sign-in tokens |
| `EMAIL_API_KEY`, `EMAIL_FROM` | Email provider key and sender address |
| `ADMIN_EMAIL` | Receives an email for every new report |
| `AI_CONFIDENCE_THRESHOLD` | Auto-publish threshold, default 80 |
| `CORS_ORIGIN` | Frontend origin(s) allowed to call the API, comma separated |
| `TEST_DATABASE_URL` | Separate database for `npm test`; it is reset and seeded on every run |
| `SEED_ADMIN_PASSWORD` | Password for the admin account created by the seed (local only) |
| `GEMINI_API_KEY` | Phase 2–3: promo extraction and Ask AI |
| `META_ACCESS_TOKEN`, `IG_BUSINESS_ID` | Phase 2: Instagram Business Discovery API |

Never commit `.env`.

### 3. Database

```bash
npx prisma migrate dev
npx prisma generate
npm run db:seed   # resets all data and loads sample brands and promos
```

Prisma 7 does not run `generate` or the seed automatically, so run `generate` after every schema change.

### 4. Run

```bash
npm run dev
npm test          # runs against TEST_DATABASE_URL
```

Check that it works:

- `GET http://localhost:3000/health` → `{ "status": "ok", ... }`
- `GET http://localhost:3000/health/db` → `{ "status": "ok", "database": "connected" }`

## Scripts

| Script | Command |
| --- | --- |
| `dev` | `node --watch --import tsx src/server.ts` |
| `start` | `tsx src/server.ts` |
| `typecheck` | `tsc` |
| `db:migrate` | `prisma migrate dev` |
| `db:generate` | `prisma generate` |
| `db:seed` | `prisma db seed` |
| `db:studio` | `prisma studio` |

## API overview

All responses are JSON. Single items return `{ data }`, paginated lists return `{ data, meta: { page, limit, total, totalPages } }`, and errors return `{ message, details }`.

Protected routes need `Authorization: Bearer <token>`. Admin routes also need the `ADMIN` role. Everything under `/me` uses the user id from the token, never from the URL, to prevent IDOR.

| Group | Endpoints | Access |
| --- | --- | --- |
| Health | `GET /health`, `GET /health/db` | Public |
| Catalog | `GET /categories`, `GET /payment-methods`, `GET /promos`, `GET /promos/:id`, `POST /promos/compare` | Public |
| Brands | `GET /brands/:slug`, `GET /brands/:slug/promos` | Public |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `GET /me` | Public / Login |
| Saved promos & calendar | `GET /me/saved-promos`, `POST` / `DELETE /me/saved-promos/:promoId`, `GET /me/calendar?month=YYYY-MM` | Login |
| Brand reminders | `GET /me/brand-reminders`, `POST` / `DELETE /me/brand-reminders/:brandId` | Login |
| Notifications | `GET /me/notifications?filter=all\|unread\|ending\|new\|report`, `GET /me/notifications/unread-count`, `PATCH /me/notifications/:id/read`, `PATCH /me/notifications/read-all` | Login |
| Community | `PUT /promos/:id/vote`, `POST /promos/:id/reports` (`{ reason, detail? }`) | Login |
| Admin: AI review | `GET /admin/review` | Admin |
| Admin: promos | `GET` / `POST /admin/promos`, `PUT` / `DELETE /admin/promos/:id`, `PATCH /admin/promos/:id/status` | Admin |
| Admin: brands | `POST /admin/brands`, `PUT /admin/brands/:id`, `POST /admin/brands/:brandId/branches`, `PUT /admin/branches/:id` | Admin |
| Admin: reports | `GET /admin/reports?status=OPEN\|RESOLVED`, `GET /admin/reports/:id`, `POST /admin/reports/:id/resolve` | Admin |

`POST /admin/reports/:id/resolve` body:

```json
{
  "cause": "SYSTEM_ERROR",
  "action": "FIXED",
  "comment": "Thanks! The end date was read wrong and is now fixed to 3 Dec.",
  "includeSimilar": true,
  "promoPatch": { "endsAt": "2026-12-03" }
}
```

`cause` is `SYSTEM_ERROR` or `NOT_SYSTEM_ERROR`. `action` is `FIXED` or `REMOVED` for a system error, and is ignored (`NONE`) otherwise.

## Data model

14 models and 13 enums. The highlights:

- **Promo:** one table for every promo type. Prices are whole rupiah (`Int`). `aiConfidence` and `aiIssues` come from the AI. Status: `DRAFT` → `PUBLISHED` → `ARCHIVED` or `REMOVED`. Published promos past `endsAt` are hidden from the catalog automatically.
- **User:** `passwordHash` is empty for Google-only accounts. `googleId` is unique.
- **PromoReport:**
  - What the user sends: `reason` (`NOT_MATCHING`, `EXPIRED`, `CANNOT_USE`, `WRONG_INFO`, `OTHER`) and an optional `detail`.
  - The admin's answer: `cause`, `action`, `adminComment`, `resolvedAt`, `resolvedBy`.
  - Only one `OPEN` report per user per promo (checked in the service).
- **Notification:**
  - Types: `PROMO_ENDING`, `NEW_PROMO`, `PROMO_STARTING`, `PROMO_ENDED`, `REPORT_RESOLVED`, `PROMO_UPDATED`, `PROMO_REMOVED`.
  - `dedupeKey` (for example `PROMO_ENDING:12`) is unique per user, so reminders are never duplicated.
  - `emailedAt` tracks what has been emailed.

## Scheduled jobs

| Job | When | What |
| --- | --- | --- |
| Ending soon | Every hour | `PROMO_ENDING` for saved promos ending within 24 hours |
| Starting | Daily 07:00 WIB | `PROMO_STARTING` for saved promos starting today |
| Ended | Daily 00:05 WIB | `PROMO_ENDED` for saved promos that ended yesterday |
| Important emails | When created | `REPORT_RESOLVED`, `PROMO_UPDATED`, `PROMO_REMOVED`, and new reports to the admin |
| Daily digest | Daily 19:00 WIB | One email per user with every other notification not yet emailed |
| AI ingest (phase 2) | Every 6 hours per brand | Fetch new posts, extract with Gemini, auto-publish or queue for review |

## Roadmap

1. Setup and data model
2. Public catalog: promo list, detail, brand page
3. Accounts (email + Google), saved promos, calendar, brand reminders
4. Admin: promos, brands and branches, AI review, reports
5. Compare, notifications, email and scheduled jobs
6. Votes, validation and tests
7. Phase 2: Instagram + website ingest with Gemini
8. Phase 3: Ask AI

## Notes

- Instagram data comes only from Meta's official Business Discovery API. It can read Business/Creator accounts but not Stories or personal accounts.
- Promoin shows a text summary and links to the original post instead of re-uploading brand posters.
- The Google sign-in button must follow Google's branding guidelines.
- Always check the original post before visiting a store; promo details can change.

## License

To be decided.
