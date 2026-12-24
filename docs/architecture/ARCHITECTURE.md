# MessKhata System Architecture

This document describes the **actual implemented architecture** of MessKhata across the Next.js App Router frontend, Server Actions, Edge Middleware, domain layer, and Supabase PostgreSQL backend.

---

## 1. High-Level Architecture

MessKhata is structured as a **Serverless Modular Monolith** built on Next.js 16 (App Router) and Supabase:

```mermaid
flowchart TB
    User["Student / Owner / Admin Browser (PWA + Offline Queue)"]
    MW["Edge Middleware (middleware.ts)\nSession Refresh & Role Route Isolation"]
    SSR["Next.js Pages & Server Components\n(/, /owner/*, /customer/*, /admin/*, /join/*)"]
    SA["Server Actions (app/actions/*.ts)\nZod + serverAuth.ts + Domain Logic"]
    API["HTTP Route Handlers\n(/api/health, /api/cron/daily-maintenance, /auth/callback)"]
    Auth["Supabase Auth (GoTrue)\nOTP, Password, Magic Link, Google OAuth"]
    DB["Supabase PostgreSQL + RLS\n(14 Tables, Triggers, Composite Indexes)"]
    RT["Supabase Realtime\n(WebSocket postgres_changes)"]
    Store["Supabase Storage\n(mess-assets bucket)"]
    Ext["External Integrations\nResend Email API & WhatsApp wa.me Deep Links"]

    User -->|HTTPS| MW
    MW --> SSR
    User -->|RPC / Action| SA
    User -->|WebSocket| RT
    Cron["Scheduled Cron"] -->|CRON_SECRET| API
    SSR -->|@supabase/ssr| Auth
    SSR -->|@supabase/ssr| DB
    SA --> DB
    SA --> Store
    SA --> Ext
    API -->|Service Role| DB
    DB -->|CDC| RT
```

---

## 2. Component Responsibilities

| Layer | Directory / Files | Responsibility |
| :--- | :--- | :--- |
| **Edge Routing & Guards** | `middleware.ts` | Refreshes `@supabase/ssr` cookies, enforces `307` login redirects on `/owner/*`, `/customer/*`, `/admin/*`, `/onboarding/*`, and isolates Founder Admins from owner/student flows. |
| **Presentation & PWA** | `app/`, `components/`, `public/sw.js` | Mobile-first React 19 UI, trilingual i18n (`LanguageProvider.tsx`), Realtime `NotificationBell.tsx`, and Service Worker offline fallback. |
| **Server Actions** | `app/actions/*.ts` (46 exported actions) | Zod input validation, server-side authorization (`lib/auth/serverAuth.ts`), IST cutoff enforcement, and Supabase mutations. |
| **HTTP Route Handlers** | `app/api/*`, `app/auth/*` (5 handlers) | Health check, nightly/monthly cron billing & maintenance, OAuth code exchange, and cookie-clearing signout. |
| **Pure Domain Layer** | `lib/domain/*.ts` | Framework-agnostic TypeScript modules for billing (`billing.ts`), cutoffs (`cutoff.ts`), kitchen KPIs (`kitchen.ts`), rolling attendance (`attendance.ts`), and schedule validation (`schedule.ts`). |
| **Security & Offline** | `lib/auth/`, `lib/security/`, `lib/offline/` | Reusable ownership guards (`serverAuth.ts`), founder verification (`requireFounderAdmin.ts`), sliding-window rate limits (`rateLimit.ts`), and `localStorage` offline skip queue (`skipQueue.ts`). |
| **Database & Storage** | `supabase/migrations/*.sql` (14 files) | 14 PostgreSQL tables, RLS policies, `SECURITY DEFINER` helpers, triggers, composite/partial indexes, and 2MB image-only storage policies. |

---

## 3. Request, Authentication & Authorization Flow

1. **Authentication (`app/login/page.tsx`, `app/auth/callback/route.ts`):**
   - Supports Google OAuth, Email OTP, Magic Link, and Email/Password via Supabase Auth.
   - `/auth/callback` exchanges the OAuth code for HTTP-only session cookies, ensures a `public.profiles` row exists, sanitizes `next` redirects against open-redirect schemes (`//`, `/\`, `http:`, `javascript:`, `data:`), and routes to `/onboarding/profile`, `/owner/setup`, `/owner/kitchen`, `/customer/today`, `/customer/pending`, or `/join`.
2. **Server Action Authorization (`lib/auth/serverAuth.ts`):**
   - Privileged actions that require `createAdminClient()` (service role) first resolve the caller's session via `supabase.auth.getUser()` and verify resource ownership (`requireMessOwner`, `requireMembershipAccess`, `requireMealEntryAccess`, `requireNotificationOwner`) before touching the database.
3. **Founder Admin Access (`lib/auth/requireFounderAdmin.ts`):**
   - Verified via `profiles.is_super_admin = true` or server-only `FOUNDER_ADMIN_EMAILS`. Unauthorized authenticated users receive `notFound()` (`404`) so `/admin` remains hidden.

---

## 4. Key Domain Workflows

### Meal Skip Request Lifecycle
```mermaid
sequenceDiagram
    participant S as Student Browser
    participant Q as skipQueue.ts (localStorage)
    participant A as mealActions.ts
    participant C as cutoff.ts (IST Clock)
    participant DB as PostgreSQL (meal_entries)
    participant RT as Supabase Realtime

    S->>S: Optimistic UI flip to Skipped (₹0)
    alt Offline
        S->>Q: enqueueOfflineSkip()
        Note over S,Q: Replayed via syncPendingSkips() on reconnect
    else Online
        S->>A: toggleMealSkipAction()
        A->>A: Zod validation + 600ms debounce Map
        A->>C: getMealCutoffStatus(Asia/Kolkata)
        alt Cutoff Passed
            A-->>S: Reject (cutoffClosed: true)
        else Before Cutoff
            A->>DB: UPDATE meal_entries SET status='skipped'
            A->>DB: INSERT notification for Owner
            DB-->>RT: Broadcast INSERT on notifications
            RT-->>S: Live update to Owner NotificationBell
        end
    end
```

---

## 5. Concurrency, Trade-offs & Known Architectural Limitations

1. **Single-Instance Rate Limiting & Debounce Maps:**
   - `lib/security/rateLimit.ts` (`otpRequestStore`, `joinRequestStore`) and `app/actions/mealActions.ts` (`recentActionTimestamps`) use in-memory `Map` structures. They reset on serverless cold starts and are not shared across multiple Vercel instances.
2. **Non-Transactional Multi-Step Writes:**
   - Operations such as `approveMembershipAction` (updating `memberships` + inserting 14 days of `meal_entries`) and `recordPaymentAction` (inserting `ledger_entries` + `notifications`) execute as sequential PostgREST calls rather than inside a single PostgreSQL `BEGIN ... COMMIT` RPC transaction.
3. **Sequential Cron Execution (`app/api/cron/daily-maintenance/route.ts`):**
   - Iterates over active messes/memberships sequentially with `last_billed_period_key` idempotency guards. At thousands of tenants, this will require queue-based batching or `pg_cron` SQL aggregation to avoid serverless function timeouts.
4. **Integer-Paise Accounting Trade-off:**
   - Storing prices as `integer` paise (`price_paise`) eliminates floating-point rounding errors, while snapshotting `price_paise_snapshot` / `unit_price` on `meal_entries` preserves immutable historical passbooks when owners update menu prices.
