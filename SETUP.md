# Peri — Full-Stack Setup Guide

Peri started as an offline, device-local period tracker. It is now an
**account-based, multi-profile** product with **email notifications**, while
keeping the original offline mode as a graceful fallback.

This guide covers running everything locally and deploying it.

---

## Architecture at a glance

```
apps:
  /            Ionic React + Vite + Capacitor frontend (web + Android)
  /server      Fastify API + Prisma/Postgres + email scheduler
  /packages/peri-core   Shared, pure phase-math engine (used by both)
```

- **Two run modes** (decided by whether a Clerk key is present):
  - **Local mode** (no `VITE_CLERK_PUBLISHABLE_KEY`): original offline behavior,
    data in device storage. No backend needed.
  - **Account mode** (key set): Clerk sign-in (Google), cloud sync, multiple
    profiles, and email notifications via the backend.
- The same phase math (`@peri/core`) runs on the client and the server, so the
  dashboard, calendar, and emails always agree.

---

## Prerequisites

- Node.js 20+ (tested on 22)
- Docker (optional, for local Postgres + Mailpit) — or any Postgres
- A [Clerk](https://clerk.com) application (for account mode)
- SMTP credentials (for sending real email) — or use Mailpit locally

---

## 1. Install

```bash
npm install        # installs the frontend, server, and shared package (workspaces)
```

## 2. Frontend only (local mode — no backend)

```bash
npm run dev        # http://localhost:5173
```

With `VITE_CLERK_PUBLISHABLE_KEY` empty in `.env`, the app runs exactly as
before: offline, device-local, no sign-in.

## 3. Backend + account mode

### 3a. Start local services (Postgres + Mailpit)

```bash
cd server
docker compose up -d        # Postgres :5432, Mailpit SMTP :1025, UI http://localhost:8025
```

### 3b. Configure the server

`server/.env` is already populated with working credentials.

> ⚠️ Do **not** run `cp .env.example .env` — it overwrites the real values with
> placeholders. Only copy the example when starting from a fresh clone, then
> fill in: `DATABASE_URL` (+ `DIRECT_URL` for Neon), `CLERK_PUBLISHABLE_KEY`,
> `CLERK_SECRET_KEY`, `SMTP_*`, `MAIL_FROM`, `SCHEDULER_SECRET`.

For Neon, set both a pooled `DATABASE_URL` (host with `-pooler`, add
`&pgbouncer=true`) and a direct `DIRECT_URL` (same host without `-pooler`).

### 3c. Create tables + seed

```bash
cd server
npx prisma db push     # creates/syncs tables (Neon-friendly; no shadow DB needed)
npm run seed           # demo user with 4 profiles in different phases
```

> Use `prisma db push` for Neon. `prisma migrate dev` needs a shadow database
> that Neon's pooled connection can't provide out of the box.

### 3d. Run the API

```bash
cd server
npm run dev        # http://localhost:8787  (health: GET /health)
```

### 3e. Enable account mode in the frontend

In the **root** `.env`:

```
VITE_CLERK_PUBLISHABLE_KEY=pk_test_xxx
VITE_API_URL=http://localhost:8787
```

In the Clerk dashboard:

- Enable **Google** as a social connection.
- Add `http://localhost:5173` to allowed origins / redirect URLs.

Then `npm run dev` (root). You'll get a sign-in screen; after Google sign-in the
app loads your profiles, and the **+** chip adds more people to track.

---

## 4. Testing the email engine

The scheduler sends one branded email per phase transition (period started,
ovulation started/ended, phase changes, upcoming-period reminder), per profile,
in each profile's local morning — to the account owner's email.

**Preview the email designs (no DB/SMTP needed):**

```bash
cd server
npm run email:preview      # writes HTML to server/.preview/, open in a browser
```

**Run the scheduler on demand (forces past the morning-hour gate):**

```bash
cd server
npm run scheduler:run                          # uses "now"
npm run scheduler:run -- --now=2024-06-15T07:30:00Z   # fast-forward "now"
```

Sent mail appears in **Mailpit** at http://localhost:8025 (logo embedded via
CID, branded layout). Run it twice for the same day — the idempotency guard
(`NotificationState` + `NotificationLog`) prevents duplicates.

**Via the HTTP endpoint (what production cron calls):**

```bash
curl -X POST http://localhost:8787/internal/run-scheduler \
  -H "x-scheduler-secret: <SCHEDULER_SECRET>"
```

---

## 5. Tests

```bash
npm test           # frontend + @peri/core + server transition-engine tests (105)
```

Key new tests:

- `packages/peri-core/src/phase.test.ts` — timezone-injected phase math.
- `server/src/scheduler/transitions.test.ts` — table-driven phase→email decisions.

---

## 6. Android (Capacitor)

The native Android build is preserved. For Google sign-in inside the Android
webview, OAuth must open in the system browser:

- Use `@capacitor/browser` with Clerk's redirect flow.
- Register your app's custom URL scheme in `capacitor.config.ts` and as a
  redirect URL in the Clerk dashboard.
- On-device local notifications (`@capacitor/local-notifications`) still work and
  complement the new email channel.

---

## 7. Deployment (recommended free-tier stack)

- **Database:** Neon (managed Postgres). Set `DATABASE_URL`.
- **API + scheduler:** Railway (or Render).
  - Deploy `/server` (`npm run build` then `npm start`, or run with `tsx`).
  - Add a **Railway Cron** job (hourly) that POSTs to
    `/internal/run-scheduler` with the `x-scheduler-secret` header.
  - Alternatively set `SCHEDULER_IN_PROCESS=true` to run an in-process hourly
    cron (fine for a single instance).
- **Frontend:** any static host / the existing GitHub Pages flow. Set
  `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_URL` at build time.
- **Deliverability:** ensure SPF/DKIM/DMARC on the `MAIL_FROM` domain.

---

## What you must provide

| Item | Where |
|---|---|
| Clerk publishable + secret keys, Google enabled | Clerk dashboard → `.env` files |
| SMTP host/port/user/pass + from-address | server `.env` |
| Postgres connection string | server `.env` (`DATABASE_URL`) |
| `SCHEDULER_SECRET` | server `.env` + the cron job header |

See [the implementation plan](../.claude/plans) for the full design rationale.
