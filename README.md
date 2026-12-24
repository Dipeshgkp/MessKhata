# MessKhata

**Multi-tenant mess management, live kitchen forecasting, and automated integer-paise billing platform built with Next.js 16, TypeScript, and Supabase PostgreSQL.**

[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-336791)](https://supabase.com/)

**Live Demo:** [https://mess-khata-lilac.vercel.app/](https://mess-khata-lilac.vercel.app/)

---

## Project Overview

Indian hostel messes and tiffin centers typically coordinate daily meal counts and monthly billing through paper registers and WhatsApp groups, leading to overcooked food ("ghost cooking"), missed skip cutoffs, and end-of-month billing disputes.

**MessKhata** replaces manual registers with a multi-tenant web application and Progressive Web App (PWA):
- **Students** view daily menus, skip meals in one tap before `Asia/Kolkata` (IST) cutoffs, select special feast dishes (Paneer vs. Chicken), schedule vacation pauses, and audit an itemized digital passbook.
- **Mess Owners** configure slots, portions, plans, and billing cycles, monitor live kitchen plate counts, log walk-in guests, share WhatsApp-formatted cook slips, and reconcile UPI/cash payments.
- **Platform Admins** verify messes, manage public discovery, and handle support/deletion requests under `/admin`.

---

## Screenshots

| Landing & Interactive Preview | Live Kitchen Dashboard (Owner) |
| :---: | :---: |
| ![Landing Page](docs/screenshots/landing-desktop.png) | ![Owner Kitchen Dashboard](docs/screenshots/owner-kitchen-desktop.png) |

| Daily Menu & Skip Controls (Student) | Digital Khata Passbook (Student) |
| :---: | :---: |
| ![Student Today View](docs/screenshots/student-today-mobile.png) | ![Student Passbook](docs/screenshots/student-passbook-mobile.png) |

---

## Key Implemented Features

- **Multi-Tenant Onboarding & Role Isolation:** Edge middleware (`middleware.ts`) and OAuth callback routing (`app/auth/callback/route.ts`) across Student, Owner, and Founder Admin portals.
- **IST Cutoff Enforcement:** Server-clock `Asia/Kolkata` validation (`lib/domain/cutoff.ts`, `lib/security/rateLimit.ts`) supporting `hours_before` and `previous_day_time` cutoffs.
- **Integer-Paise Billing Engine:** Supports `pay_per_meal`, `weekly`, and `monthly` flat plans with mid-month pro-ration, skip-credit caps, pause deductions, special meal surcharges, and dual billing cycles (`calendar_first` vs. `joining_anniversary`).
- **Live Kitchen & Cook Slip:** Single-pass $O(N)$ plate aggregation (Full, Half, Custom, Paneer, Chicken, Skipped) with walk-in guest support and WhatsApp `wa.me` cook slips (`lib/domain/kitchen.ts`).
- **Offline-First Skip Queue:** Service Worker shell caching (`public/sw.js`) paired with a `localStorage` queue (`lib/offline/skipQueue.ts`) that syncs pending skips on reconnect and prunes stale actions whose cutoff elapsed.
- **Real-Time Notifications & Trilingual UI:** Supabase Realtime `postgres_changes` listener (`components/ui/NotificationBell.tsx`) and English (`en`), Hindi (`hi`), and Marathi (`mr`) localization (`lib/i18n/translations.ts`).

---

## Technology Stack

- **Frontend:** Next.js 16.4.6 (App Router, Turbopack), React 19.3.0, TypeScript 5, Tailwind CSS 4, Lucide React
- **Backend:** Next.js Server Actions (`app/actions/*.ts` — 46 exported actions), Route Handlers (`app/api/*`, `app/auth/*`), Zod 4 validation
- **Database & BaaS:** Supabase PostgreSQL (14 tables, RLS, triggers, composite/partial indexes), Supabase Auth (OTP, Password, Magic Link, Google OAuth), Supabase Realtime, Supabase Storage
- **Security & Utilities:** Edge Middleware (`@supabase/ssr`), server-side resource ownership guards (`lib/auth/serverAuth.ts`), `qrcode`, Resend Email API (`app/actions/support.ts`)
- **Testing & CI:** Playwright, `tsx` domain & RLS verification scripts, GitHub Actions (`.github/workflows/ci.yml`)

---

## System Architecture

```mermaid
flowchart TB
    User["Student / Owner / Admin Browser (PWA + Offline Queue)"]
    MW["Edge Middleware (middleware.ts)\nSession Refresh & Role Guards"]
    SSR["Next.js App Router Pages & SSR"]
    SA["Server Actions (app/actions/*.ts)\nZod + serverAuth.ts + lib/domain/*"]
    API["HTTP Route Handlers\n(/api/health, /api/cron/daily-maintenance, /auth/callback)"]
    Supa["Supabase Platform\nPostgreSQL + RLS | Auth | Realtime | Storage"]

    User -->|HTTPS| MW --> SSR
    User -->|Action RPC| SA --> Supa
    User -->|WebSocket| Supa
    Cron["Scheduled Cron"] -->|CRON_SECRET| API --> Supa
    SSR -->|@supabase/ssr| Supa
```

See [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) for sequence diagrams, concurrency mechanisms, and design trade-offs.

---

## Database Design & Multi-Tenancy

MessKhata uses **14 relational PostgreSQL tables** across 14 SQL migrations (`supabase/migrations/`):
- **Tenant & Identity:** `profiles`, `messes`, `mess_open_days`, `meal_slots`, `portion_types`, `plans`
- **Operations & Attendance:** `memberships`, `menus`, `meal_entries`, `holidays`, `pauses`
- **Financials & Platform:** `ledger_entries`, `notifications`, `support_tickets`

Key database protections:
- **Row-Level Security (RLS):** Tenant isolation via `SECURITY DEFINER` helpers (`is_mess_owner()`, `is_approved_member()`, `is_membership_owner()`).
- **Indexes & Constraints:** Composite indexes (`idx_meal_entries_mess_date_slot`, `idx_meal_entries_membership_date`, `idx_ledger_entries_membership_date`), partial unique index on `meal_entries (membership_id, date, slot_id) WHERE membership_id IS NOT NULL` (allowing `NULL` `membership_id` for walk-in guests), and partial discovery index `idx_messes_public_discovery`.
- **Immutable Price Snapshots:** `meal_entries.price_paise_snapshot` and `unit_price` preserve historical passbook accuracy even if owners update portion prices later.

---

## Performance Benchmarks

> **Disclaimer:** Domain scalability benchmarks below were executed in-process against synthetic datasets on local hardware (`AMD Ryzen 7 7735HS`, `15.19 GB RAM`, `Windows 11`, `Node.js v22.19.0`) and do **not** represent remote production database throughput or real user traffic.

| Benchmark | Workload | Measured Result | Verification |
| :--- | :--- | :--- | :--- |
| Monthly Billing & Khata Calculation | 5,000 simulated students (300,000 meals) | **376.64 ms avg** (398.48 ms p95), **100% accuracy** (5,000/5,000) | `scripts/benchmarks/bench-billing-and-kitchen.ts` |
| Rolling 14-Day Attendance Generation | 5,000 simulated students (130,000 entries) | **21.92 ms avg** (22.35 ms p95) | `scripts/benchmarks/bench-billing-and-kitchen.ts` |
| Kitchen KPI Aggregation | 5,000 meal records | **0.030 ms avg** (single-pass $O(N)$) | `scripts/benchmarks/bench-billing-and-kitchen.ts` |
| Edge Middleware `307` Redirect (`next start`) | 15 seq + 50 concurrent bursts | **3.55 ms avg** seq; **425.9 req/s** at `c=50` (0% err) | `scripts/benchmarks/bench-http-and-db.ts` |
| PostgreSQL Indexed Scans | `messes` & `meal_entries` | **0.093 ms** (`idx_messes_public_discovery`), **1.362 ms** (`idx_meal_entries_mess_date_status`) | `EXPLAIN (ANALYZE, BUFFERS)` |
| Offline Skip Queue Reconciliation | 200 items (100 expired, 100 valid) | **38.12 ms avg** (100 synced, 100 pruned) | `scripts/benchmarks/bench-cutoff-and-offline.ts` |

Full methodology, warm-up rules, and raw JSON outputs are documented in [docs/benchmarks/BENCHMARKS.md](docs/benchmarks/BENCHMARKS.md).

---

## Security Considerations

- **Server-Side Ownership Enforcement:** Privileged Server Actions using `createAdminClient()` validate caller identity (`supabase.auth.getUser()`) and tenant/resource ownership via `lib/auth/serverAuth.ts` (`requireMessOwner`, `requireMembershipAccess`, `requireMealEntryAccess`, `requireNotificationOwner`).
- **Admin & Cron Protection:** `/api/cron/daily-maintenance` requires `CRON_SECRET` from environment variables with no hardcoded fallback; `/admin` routes verify `profiles.is_super_admin` or server-only `FOUNDER_ADMIN_EMAILS` and return `404` to unauthorized users.
- **Open-Redirect & Storage Hardening:** Redirect targets are sanitized in `app/login/page.tsx` and `app/auth/callback/route.ts`; `mess-assets` storage uploads are scoped to the owner's `mess_id` folder with a 2 MB image limit.

---

## Installation & Local Development

### Prerequisites
- Node.js `>= 20` (tested on `v22.19.0`)
- A Supabase project with migrations from `supabase/migrations/` applied (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md))

### Setup
```bash
# 1. Install dependencies
npm ci

# 2. Configure environment variables
cp .env.example .env.local
# Populate NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET, and optional RESEND_API_KEY

# 3. Start local development server
npm run dev
```

---

## Testing

```bash
# TypeScript & ESLint checks
npx tsc --noEmit
npm run lint

# Isolated unit & security regression tests (safe for CI, no live DB required)
npx tsx scripts/test-schedule.ts
npx tsx scripts/test-attendance.ts
npx tsx scripts/test-kitchen.ts
npx tsx scripts/test-billing.ts
npx tsx scripts/test-security.ts
npx tsx scripts/test-auth-security-regression.ts

# Full suite including live Supabase schema & RLS integration tests (requires .env.local)
npm test

# Production build
npm run build
```

---

## Project Structure

```text
├── app/                    # Next.js App Router pages, API routes, and Server Actions
├── components/             # Reusable UI, kitchen modals, i18n provider, Realtime bell
├── docs/
│   ├── architecture/       # System architecture & Mermaid diagrams (ARCHITECTURE.md)
│   ├── audits/             # Historical QA & readiness audit reports + index
│   ├── benchmarks/         # Benchmark methodology & results (BENCHMARKS.md)
│   ├── screenshots/        # Sanitized UI screenshots
│   └── DEPLOYMENT.md       # Supabase + Vercel deployment guide
├── lib/
│   ├── auth/               # Server-side ownership guards & founder admin verification
│   ├── domain/             # Pure TypeScript billing, cutoff, kitchen, schedule logic
│   ├── offline/            # Offline skip queue & stale cutoff pruning
│   ├── security/           # Sliding-window rate limiters & IST server clock checks
│   └── supabase/           # SSR, browser, and admin Supabase client factories
├── public/                 # PWA manifest, Service Worker (sw.js), icons, promo videos
├── scripts/
│   ├── benchmarks/         # Reproducible benchmark scripts & JSON outputs
│   ├── marketing/          # Promotional walkthrough video scripts
│   └── test-*.ts           # Unit, security regression, and DB integration tests
├── supabase/
│   ├── migrations/         # 14 PostgreSQL schema, RLS, index, and feature migrations
│   └── tests/              # SQL RLS isolation test
└── tests/e2e/              # Playwright E2E test suite
```

---

## Known Limitations

- **Single-Process Rate Limiting & Debounce:** `lib/security/rateLimit.ts` and `mealActions.ts` use in-memory `Map` stores, which do not share state across multiple serverless instances and reset on cold starts.
- **Non-Transactional Multi-Step Writes:** Multi-table mutations (such as membership approval + 14-day meal generation) run as sequential PostgREST queries rather than atomic PostgreSQL RPC transactions.
- **Sequential Cron Batching:** `/api/cron/daily-maintenance` processes active messes sequentially, which will require queued/batched execution at larger tenant scale.
- **Unpaginated Lists:** Owner member/dues tables and admin directory queries currently fetch full result sets without cursor pagination.

---

## Author

**Dipesh Yadav**  
GitHub: [https://github.com/Dipeshgkp](https://github.com/Dipeshgkp)  
LinkedIn: [https://linkedin.com/in/dipesh-yadav-6712b3308](https://linkedin.com/in/dipesh-yadav-6712b3308)
