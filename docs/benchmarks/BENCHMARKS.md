# MessKhata — Project Impact, Performance & Benchmark Report

> **Audit & Benchmark Date:** December 22, 2026  
> **Project:** MessKhata (`messkhata@0.1.0`) — Next.js 16.4.6 / React 19.3.0 / TypeScript 5 / Supabase PostgreSQL  
> **Scope:** Controlled local & isolated-DB performance, scalability, reliability, security, and correctness benchmarking. Zero production application code was modified and zero real user data was altered.

---

## 1. Executive Summary

We executed an empirical, end-to-end engineering benchmark and test audit on **MessKhata**, a multi-tenant SaaS & Progressive Web App (PWA) for mess kitchen headcount forecasting, cutoff-enforced meal skipping, and automated monthly *khata* billing.

- **Existing Domain & Live DB Test Suite (`npm test`):** **7/7 test scripts passed (100% pass rate)** across schedule validation, rolling attendance generation, kitchen KPI aggregation, billing math, rate limiting/cutoff security, schema/RLS verification, and live Supabase RLS isolation.
- **Synthetic Billing & Attendance Scalability:** Tested up to **5,000 simulated students (300,000 monthly meal records)**. Monthly billing + double-entry *khata* balance computation completed in **376.64 ms avg (398.48 ms p95)** with **5,000/5,000 (100.00%)** exact integer-*paise* accuracy. Rolling 14-day attendance generation for **5,000 students (130,000 meal entries)** completed in **21.92 ms avg (22.35 ms p95)**.
- **Production HTTP Concurrency (`next start`):** Tested up to **50 concurrent requests** with **0.00% error rate** across `/api/health` (**210.2 req/s** at c=10, **186.1 req/s** at c=50), Edge Middleware auth redirects (`/owner/kitchen` -> `307`, **425.9 req/s** at c=50, **3.55 ms** avg sequential), and SSR public mess discovery (`/?landing=true`, **40.9 req/s** at c=50).
- **PostgreSQL Index Verification (`EXPLAIN (ANALYZE, BUFFERS)`):** Verified `Index Scan` on `idx_messes_public_discovery` (**0.093 ms** DB execution time) and `idx_meal_entries_mess_date_status` (**1.362 ms** DB execution time).
- **Honest Architectural Gaps Found:** Several service-role Server Actions in `app/actions/ownerActions.ts` lack caller session/ownership checks; `lib/security/rateLimit.ts` uses single-instance in-memory `Map` storage; multi-step DB writes are not wrapped in SQL transactions; and Playwright E2E / large-tenant DB batch cron scalability beyond synthetic single-node benchmarks remain **NOT VERIFIED** under multi-node production load.

---

## 2. Project Overview

**MessKhata** digitizes daily operations for Indian hostel messes and tiffin centers:
- **Student Portal (`/customer/*`, `/join/*`):** Daily menu viewing, IST cutoff-enforced 1-tap meal skip/unskip, Paneer vs. Chicken special feast selection, vacation pauses, monthly calendar, digital passbook, and UPI payment reporting.
- **Owner Portal (`/owner/*`):** 5-step mess setup, slot/cutoff/portion/plan configuration, dual billing cycles (`calendar_first` with mid-month proration vs. `joining_anniversary`), real-time kitchen plate counts, walk-in guest logging, WhatsApp cook slips, member approvals, and dues/khata ledger.
- **Founder Super Admin (`/admin/*`):** Platform metrics, mess verification/discovery controls, support ticket desk (with Resend email forwarding), deletion queue, and manual cron trigger.

*(Note: No real production user counts, traffic, or revenue metrics are claimed; all scale numbers below represent controlled synthetic workloads.)*

---

## 3. Test Environment

| Component | Specification / Version |
| :--- | :--- |
| **CPU** | AMD Ryzen 7 7735HS with Radeon Graphics (8 physical cores, 16 logical processors) |
| **Memory (RAM)** | 15.19 GB |
| **Operating System** | Microsoft Windows 11 Home Single Language (10.0.26300) |
| **Node.js / npm** | `v22.19.0` / `10.9.3` |
| **Next.js / React** | `next@16.4.6` (Turbopack production build + `next start`), `react@19.3.0` |
| **Database** | Managed Supabase PostgreSQL (accessed over HTTPS REST & Supabase MCP SQL) |
| **TypeScript / Runner** | `typescript@^5`, `tsx@4.23.16` |

---

## 4. Benchmark Methodology

1. **Warm-up & Repeated Runs:**
   - Domain & DB benchmarks executed **1 warm-up pass** followed by **5 measured runs** using `perf_hooks.performance.now()`, `process.memoryUsage().heapUsed`, and `process.cpuUsage()`.
   - HTTP benchmarks executed **2 warm-up requests** followed by **10–15 sequential requests** and **concurrent bursts (`c=10`, `c=25`, `c=50`)** via `Promise.all` against an isolated production `next start -p 3001` server.
2. **Metrics Reported:** Minimum, Average, Median, 95th Percentile (p95), Maximum latency, throughput (`ops/sec` or `req/sec`), error rate (`%`), peak heap delta (`MB`), and CPU time (`ms`).
3. **Independent Accuracy Verification:** In `benchmarks/bench-billing-and-kitchen.ts`, every synthetic student's billed total was independently computed from raw parameters and asserted against `calculatePayPerMeal()`, `calculateFlatPlanBilling()`, and `calculateKhataBalance()` to verify 100% integer-*paise* equality.
4. **Isolation:** All synthetic student datasets, offline queue mocks, and HTTP tests ran locally without mutating production tables or real user records.

---

## 5. Performance Benchmark Results

### 5.1 Production HTTP Endpoint Latency & Concurrency (`next start -p 3001`)

| Endpoint | Status | Seq Runs | Min (ms) | Avg (ms) | Median (ms) | p95 (ms) | Max (ms) | c=50 Throughput | c=50 Error Rate |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /api/health` | `200` | 15 | 4.97 | 8.57 | 8.26 | 14.50 | 14.50 | **186.1 req/s** | 0.00% |
| `GET /owner/kitchen` (Middleware 307) | `307` | 15 | 2.47 | 3.55 | 3.40 | 5.08 | 5.08 | **425.9 req/s** | 0.00% |
| `GET /?landing=true` (SSR + Supabase) | `200` | 10 | 275.93 | 431.65 | 340.62 | 1109.03 | 1109.03 | **40.9 req/s** | 0.00% |

**Concurrency Breakdown (`c=10`, `c=25`, `c=50`):**
- `/api/health`: `c=10` -> 47.58 ms wall (210.2 req/s); `c=25` -> 119.74 ms wall (208.8 req/s); `c=50` -> 268.63 ms wall (186.1 req/s).
- `/owner/kitchen` (Edge redirect): `c=10` -> 27.70 ms wall (361.1 req/s); `c=25` -> 76.36 ms wall (327.4 req/s); `c=50` -> 117.40 ms wall (425.9 req/s).
- `/?landing=true` (SSR + remote Supabase round-trip): `c=10` -> 1416.79 ms wall (7.1 req/s); `c=25` -> 1312.63 ms wall (19.0 req/s); `c=50` -> 1223.42 ms wall (40.9 req/s).

**Bottleneck Analysis:** `/?landing=true` spends ~155 ms avg on the remote Supabase discovery query (`publicDiscoveryQuery`) plus Next.js SSR rendering, whereas purely local Edge Middleware (`3.55 ms` avg) and `/api/health` (`8.57 ms` avg) are ~50–120× faster.

### 5.2 Database Query Performance & PostgreSQL Execution Plans

| Query / Operation | Rows | Min (ms) | Avg (ms) | Median (ms) | p95 (ms) | Max (ms) | DB Execution Plan (`EXPLAIN ANALYZE`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| Public Discovery (`messes` `is_public & is_published`) | 1 | 117.37 | 154.78 | 128.12 | 269.03 | 269.03 | `Index Scan using idx_messes_public_discovery` (**0.093 ms** DB exec, 2 shared hit buffers) |
| Meal Entries Slot/Date (`meal_entries`) | 0* | 100.43 | 115.33 | 115.80 | 132.53 | 132.53 | `Index Scan using idx_meal_entries_mess_date_status` (**1.362 ms** DB exec, 2 shared hit buffers) |
| Approved Memberships (`memberships`) | 0* | 109.91 | 119.47 | 118.20 | 129.42 | 129.42 | Uses `idx_memberships_mess_status` |

*\*Note: Client-measured latency (~115–155 ms) includes HTTPS network round-trip from local machine to remote Supabase cloud; PostgreSQL internal execution time measured via `EXPLAIN (ANALYZE, BUFFERS)` is **0.093 ms – 1.362 ms**. Large-table multi-thousand-row DB latency is **NOT VERIFIED** on remote free-tier DB.*

### 5.3 Domain Engine, Cutoff, Rate Limiter & Offline Queue Benchmarks

| Operation | Workload | Min (ms) | Avg (ms) | Median (ms) | p95 (ms) | Max (ms) | Throughput |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `getMealCutoffStatus()` | 1,000 calls | 155.65 | 183.97 | 164.40 | 239.05 | 239.05 | **5,436 ops/sec** |
| `verifyServerCutoffNotPassed()` | 1,000 calls | 87.83 | 96.60 | 94.79 | 106.06 | 106.06 | **10,352 ops/sec** |
| `checkJoinRequestRateLimit()` | 5,000 checks | 2.35 | 9.59 | 5.48 | 19.72 | 19.72 | **521,624 ops/sec** |
| `syncPendingSkips()` (Offline Queue) | 200 items (100 expired, 100 valid) | 36.84 | 38.12 | 37.83 | 40.12 | 40.12 | **5,246 items/sec** |

---

## 6. Scalability Test Results (100 to 5,000 Simulated Students)

Executed via `scripts/benchmarks/bench-billing-and-kitchen.ts` across **100, 500, 1,000, and 5,000 simulated students** (60 meal records/student/month = **6,000 to 300,000 meal records**; 26 entries/student for 14-day rolling attendance = **2,600 to 130,000 entries**):

| Workload (Students) | Meal Records | Billing Avg (ms) | Billing p95 (ms) | Billing Throughput | Billing Accuracy | Attendance Gen Avg (ms) | Kitchen KPI Avg (ms) | Peak Billing Heap Delta (MB) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **100** | 6,000 | 8.09 | 8.77 | 12,364 students/s | 100/100 (100%) | 1.83 (2,600 rows) | 0.014 | 0.72 |
| **500** | 30,000 | 38.89 | 40.22 | 12,856 students/s | 500/500 (100%) | 6.06 (13,000 rows) | 0.036 | 2.33 |
| **1,000** | 60,000 | 75.67 | 77.96 | 13,215 students/s | 1,000/1000 (100%) | 4.31 (26,000 rows) | 0.078 | 2.67 |
| **5,000** | 300,000 | **376.64** | **398.48** | **13,275 students/s** | **5,000/5,000 (100%)** | **21.92** (130,000 rows) | **0.030** | **11.17** |

**Scaling Observations:**
- **Linear $O(N)$ Scaling:** From 100 to 5,000 students (50× increase), billing compute time scaled cleanly linearly from `8.09 ms` to `376.64 ms` (~46.5×), maintaining ~13,200 students/sec (~796,000 meal records/sec) with zero accuracy drift.
- **Maximum Successfully Tested Workload:** **5,000 simulated students / 300,000 meal records** (in-process domain engine) and **50 concurrent HTTP requests** (local Next.js production server).
- **Nightly Cron End-to-End DB Scalability:** Remote DB batch execution of `/api/cron/daily-maintenance` at 5,000-student scale was **NOT VERIFIED** (only domain logic was scaled to 5,000 students to avoid polluting production Supabase tables).

---

## 7. Reliability and Correctness Results

- **Automated Unit & Live DB Test Suite (`npm test`):** **7/7 scripts passed (100%)**:
  - `scripts/test-schedule.ts` (7 assertions): Slot overlap detection, weekday disjointness, positive *paise* checks, `hours_before` cutoff math.
  - `scripts/test-attendance.ts` (6 assertions): Rolling 14-day generation, full-day/slot-specific holidays, weekday skips, pause intervals, custom default portions.
  - `scripts/test-kitchen.ts` (5 assertions): Plate counts, portion breakdown, special opt-ins, revenue paise, WhatsApp Cook Slip formatting.
  - `scripts/test-billing.ts` (25 assertions): Eaten-only vs. unskipped billing, skip credit caps, mid-month pro-rating, pause deductions, special addons, advance/due balances, WhatsApp reminder URLs, CSV export.
  - `scripts/test-security.ts` (15 assertions): OTP 60s cooldown, join request 5-attempt cap, IST server-clock cutoff enforcement.
  - `scripts/verify-schema.ts`: Verified all 14 migration files, 13 core tables + `support_tickets`, and RLS enabled on all core tables.
  - `scripts/test-live-db.ts`: Verified live Supabase connectivity and that unauthenticated `anon` queries return `0` rows from `meal_entries` and `ledger_entries`.
- **Offline Queue Recovery (`bench-cutoff-and-offline.ts`):** Out of **200** queued offline skips (**100** past-cutoff, **100** future-valid), `syncPendingSkips()` synced **100/100** valid skips, pruned **100/100** expired skips, emitted **100** `messkhata:offline-skip-expired` events, and left **0** items stuck in `localStorage`.
- **Rate Limiter Correctness:** Across 5,000 join checks (800 unique keys), exactly **4,000** (`800 × 5`) were allowed and **1,000** exceeding the 5-attempt window were blocked; OTP cooldown blocked immediate retry (`otpFirstAllowed: true`, `otpCooldownBlocked: true`).
- **E2E Playwright Suite (`tests/e2e/messkhata.spec.ts`):** **NOT VERIFIED** in this benchmark session (Playwright browser suite was not re-executed during this read-only benchmark pass).

---

## 8. Security Findings

1. **Implemented & Verified Controls:**
   - **Row Level Security (RLS):** Verified enabled on all 13 core tables + `support_tickets`; `anon` client returned `0` rows for `meal_entries` and `ledger_entries`.
   - **Edge Middleware Route Protection:** Verified `GET /owner/kitchen` returns `307` -> `/login?redirect=%2Fowner%2Fkitchen` with `0.00%` bypass at `c=50` concurrency.
   - **Open-Redirect Protection:** `app/login/page.tsx` and `app/auth/callback/route.ts` sanitize redirect paths against `//`, `/\`, `http:`, `javascript:`, and `data:`.
   - **Server-Side IST Clock Authority:** `verifyServerCutoffNotPassed()` evaluates cutoffs on server IST time (`10,352 ops/sec`), immune to client clock manipulation.
   - **Storage Hardening:** `20261126000006_security_hardening.sql` scopes `mess-assets` uploads to `messes.owner_id = auth.uid()` and restricts files to 2MB PNG/JPEG/WEBP.
2. **Vulnerabilities / Gaps Found in Code Inspection:**
   - **Missing Caller Authorization in Service-Role Owner Actions (`app/actions/ownerActions.ts`):** `approveMembershipAction` (line 21), `updateMealStatusAction` (line 1042), `bulkUpdateMealStatusAction` (line 1089), `rejectMembershipAction` (line 1138), and `removeMembershipAction` (line 1203) invoke `createAdminClient()` (which bypasses RLS) without calling `supabase.auth.getUser()` or verifying `messes.owner_id === user.id`.
   - **Single-Instance In-Memory Rate Limiter (`lib/security/rateLimit.ts`):** Uses process-local `Map` stores; state is lost on serverless cold starts and not shared across concurrent Vercel instances.
   - **Non-Transactional Multi-Step Writes:** Server Actions execute sequential PostgREST calls without PostgreSQL `BEGIN...COMMIT` RPC wrappers.

---

## 9. Verified Measurable Achievements (Top 10)

1. **5,000-Student Monthly Billing Scalability (100% Accuracy):** Computed monthly charges & double-entry *khata* balances across **5,000 simulated students (300,000 meal records)** in **376.64 ms avg (398.48 ms p95)** with **5,000/5,000** exact integer-*paise* accuracy. *(Category: Performance / Scalability / Correctness | Resume Relevance: **9/10**)*
2. **Rolling 14-Day Attendance Generation:** Generated **130,000 meal entries** for **5,000 simulated students** respecting holidays, weekday rules, and pauses in **21.92 ms avg (22.35 ms p95)**. *(Category: Performance / Resource Efficiency | Resume Relevance: **9/10**)*
3. **Sub-Millisecond Kitchen Headcount Aggregation:** Aggregated Full/Half/Special/Skipped plate KPIs for **5,000 records** in **0.030 ms avg** via single-pass $O(N)$ reduction. *(Category: Performance / Engineering Complexity | Resume Relevance: **8/10**)*
4. **Edge Middleware Auth Redirect Throughput:** Enforced unauthenticated `307` redirects at **3.55 ms avg** sequential and **425.9 req/s** at **50 concurrent requests** (`0.00%` error rate). *(Category: Security / Performance | Resume Relevance: **8/10**)*
5. **PostgreSQL Indexed Query Execution:** Verified `Index Scan` plans via `EXPLAIN (ANALYZE, BUFFERS)` achieving **0.093 ms** DB execution on `idx_messes_public_discovery` and **1.362 ms** on `idx_meal_entries_mess_date_status`. *(Category: Scalability / Performance | Resume Relevance: **9/10**)*
6. **Offline Skip Queue Synchronization & Stale Pruning:** Processed **200** queued offline meal skips in **38.12 ms avg**, syncing **100/100** valid items and pruning **100/100** expired items against IST cutoffs. *(Category: Reliability / Real-World User Impact | Resume Relevance: **9/10**)*
7. **Server-Side IST Cutoff Enforcement Throughput:** Evaluated `verifyServerCutoffNotPassed()` at **10,352 ops/sec** (`96.60 ms` per 1,000 calls), preventing client clock tampering. *(Category: Security / Correctness | Resume Relevance: **8/10**)*
8. **Sliding-Window Rate Limiter Throughput:** Executed `checkJoinRequestRateLimit()` at **521,624 ops/sec** (`9.59 ms` per 5,000 checks), enforcing 5-attempt / 15-min caps and 60s OTP cooldowns. *(Category: Security / Performance | Resume Relevance: **7/10**)*
9. **Production SSR + Health Endpoint Concurrency:** Handled **50 concurrent requests** with **0.00% error rate** at **186.1 req/s** (`/api/health`) and **40.9 req/s** (`/?landing=true` SSR + Supabase). *(Category: Reliability / Scalability | Resume Relevance: **8/10**)*
10. **Comprehensive Automated Test & Schema Verification:** Achieved **7/7 (100%)** pass rate on `npm test` covering 58+ unit assertions, 14 SQL migrations, and live Supabase RLS isolation checks. *(Category: Reliability / Engineering Complexity | Resume Relevance: **8/10**)*

---

## 10. Failed Tests and Limitations

- **Zero Failed Automated Tests in `npm test`:** All 7 scripts in `scripts/run-all-tests.ts` passed (`exit code 0`).
- **Metrics Marked `NOT VERIFIED`:**
  1. **Production Traffic, Active Users, Revenue, and Uptime:** `NOT VERIFIED` (no production telemetry in repository).
  2. **5,000-Student End-to-End Cron DB Write Latency (`/api/cron/daily-maintenance`):** `NOT VERIFIED` (benchmarked in-process domain billing/attendance at 5,000 students rather than inserting 300,000 rows into live Supabase to protect production data).
  3. **Playwright Browser E2E Suite (`tests/e2e/messkhata.spec.ts`):** `NOT VERIFIED` during this benchmark run.
  4. **Multi-Instance Distributed Rate Limiting:** `NOT VERIFIED` (current implementation is single-process `Map`-based).
- **Architectural Limitations:**
  - Sequential loop inside `/api/cron/daily-maintenance` will hit serverless timeouts at high tenant counts without queue batching.
  - Missing `getUser()` + `owner_id` check in 5 `createAdminClient()` Server Actions in `app/actions/ownerActions.ts`.

---

## 11. Recommended Resume Bullet Points

### Five Evidence-Backed, Quantified Resume Bullet Points
1. **Benchmarked** an integer-*paise* double-entry billing engine in TypeScript across **5,000 simulated students (300,000 meal records)**, completing monthly pro-rata, skip-credit, and *khata* balance generation in **376.64 ms avg (398.48 ms p95)** with **100% calculation accuracy**.
2. **Implemented** a rolling 14-day attendance generator and single-pass $O(N)$ kitchen KPI aggregator capable of generating **130,000 meal entries** in **21.92 ms avg** and computing plate breakdowns for **5,000 records** in **0.030 ms avg**.
3. **Designed** a 14-table multi-tenant PostgreSQL schema on Supabase with Row Level Security (RLS) and composite/partial indexes (`idx_messes_public_discovery`, `idx_meal_entries_mess_date_status`), achieving **0.093 ms – 1.362 ms** indexed DB execution times verified via `EXPLAIN (ANALYZE, BUFFERS)`.
4. **Engineered** an offline-first PWA skip queue backed by Service Workers and `localStorage` that reconciles **200** queued meal toggles in **38.12 ms avg** while pruning **100%** of stale actions whose server `Asia/Kolkata` cutoff elapsed.
5. **Hardened** Edge Middleware (`3.55 ms` avg `307` redirect, **425.9 req/s** at 50 concurrent requests) alongside server-side IST cutoff validation (**10,352 ops/sec**) and sliding-window rate limiting (**521,624 ops/sec**).

### Three Strongest Recommended Bullets (One-Page Resume)
1. **Benchmarked** an integer-*paise* billing and double-entry *khata* engine across **5,000 simulated students (300,000 meal records)** in **376.64 ms avg (398.48 ms p95)** with **100% accuracy**, alongside **21.92 ms** rolling 14-day attendance generation for **130,000 entries**.
2. **Architected** a 14-table multi-tenant PostgreSQL schema with Row Level Security and composite indexes, verifying **0.093 ms – 1.362 ms** index-scan execution via `EXPLAIN ANALYZE` and handling **50 concurrent HTTP requests** with **0.00% errors** (`425.9 req/s` Edge auth redirects).
3. **Built** an offline-first PWA skip queue and server-enforced IST cutoff guard (**10,352 ops/sec**), reconciling **200** queued offline meal actions in **38.12 ms avg** while pruning **100%** of expired cutoffs.

### Concise Project Summary
Built **MessKhata**, a multi-tenant Next.js 16 (TypeScript) and Supabase PostgreSQL SaaS/PWA for mess kitchen forecasting and automated monthly billing—benchmarked at **5,000 simulated students (300,000 meal records)** in **376.64 ms** with **100% billing accuracy**, indexed sub-2ms DB scans, and offline-first PWA recovery.

---

## 12. Interview Questions (Arising from Measured Achievements)

1. *From Achievement 1:* **Why did billing 5,000 students (300,000 meal records) take 376 ms in memory, and what would happen when reading those 300,000 rows from PostgreSQL?**
   - *Answer:* In-memory array iteration is $O(N)$ CPU-bound (~13,275 students/s). Reading 300,000 rows over PostgREST in one request would hit network payload and serverless timeout limits, so production scaling requires SQL-side aggregation or batched background queues per mess.
2. *From Achievement 4:* **Why is your Edge Middleware `307` redirect (3.55 ms) ~120× faster than `/?landing=true` (431.65 ms)?**
   - *Answer:* Unauthenticated requests to `/owner/kitchen` short-circuit in Edge Middleware and return a `307` immediately without querying Supabase or rendering React SSR, whereas `/?landing=true` awaits a remote Supabase discovery query (`~155 ms`) plus React SSR.
3. *From Achievement 5:* **Show how `idx_messes_public_discovery` works in PostgreSQL.**
   - *Answer:* It is a partial index (`WHERE is_public = true AND is_published = true`), keeping the index tiny and allowing an `Index Scan` in `0.093 ms` with only 2 shared buffer hits.
4. *From Achievement 6:* **How do you guarantee an offline student doesn't exploit the offline queue to skip a meal after cutoff?**
   - *Answer:* `syncPendingSkips()` checks `isQueuedItemCutoffPassed()` on the client, and even if bypassed, `toggleMealSkipAction()` re-validates against server IST time (`verifyServerCutoffNotPassed`) and rejects expired skips.
5. *From Security Findings:* **You found missing `getUser()` checks in `ownerActions.ts`—how would you fix them cleanly?**
   - *Answer:* Extract a shared `requireMessOwner(messId)` helper that calls `supabase.auth.getUser()` and verifies `messes.owner_id === user.id` before any `createAdminClient()` mutation.

---

## 13. Reproduction Commands

```bash
# 1. Run full domain & live Supabase RLS test suite
npm test

# 2. Run synthetic scalability benchmarks (100, 500, 1,000, 5,000 students)
npx tsx scripts/benchmarks/bench-billing-and-kitchen.ts

# 3. Run cutoff, rate-limiter, and offline skip-queue benchmarks
npx tsx scripts/benchmarks/bench-cutoff-and-offline.ts

# 4. Build production bundle, start isolated server on port 3001, and run HTTP/DB benchmarks
npm run build
npx next start -p 3001
npx tsx scripts/benchmarks/bench-http-and-db.ts
```

---

## 14. Supporting Evidence & Artifacts

- **Benchmark Scripts:**
  - `scripts/benchmarks/bench-billing-and-kitchen.ts`
  - `scripts/benchmarks/bench-cutoff-and-offline.ts`
  - `scripts/benchmarks/bench-http-and-db.ts`
- **Raw JSON Benchmark Outputs:**
  - `scripts/benchmarks/results/billing-kitchen-results.json`
  - `scripts/benchmarks/results/cutoff-offline-results.json`
  - `scripts/benchmarks/results/http-db-results.json`

---

## Final Summary Table

| Metric | Tested Workload | Actual Result | Verification Status | Evidence | Resume Relevance Score |
| :--- | :--- | :--- | :---: | :--- | :---: |
| Monthly Billing Generation & Accuracy | 5,000 simulated students (300,000 meals) | 376.64 ms avg (398.48 ms p95), 100% accuracy (5,000/5,000) | **VERIFIED** | `scripts/benchmarks/results/billing-kitchen-results.json` | **9 / 10** |
| Rolling 14-Day Attendance Generation | 5,000 simulated students (130,000 entries) | 21.92 ms avg (22.35 ms p95), 0 errors | **VERIFIED** | `scripts/benchmarks/results/billing-kitchen-results.json` | **9 / 10** |
| Kitchen KPI Aggregation | 5,000 meal records | 0.030 ms avg (0.035 ms p95) | **VERIFIED** | `scripts/benchmarks/results/billing-kitchen-results.json` | **8 / 10** |
| Production HTTP `/api/health` | 15 seq + c=10/25/50 bursts | 8.57 ms avg seq; 186.1 req/s at c=50 (0% err) | **VERIFIED** | `scripts/benchmarks/results/http-db-results.json` | **8 / 10** |
| Middleware Auth `307` Redirect | 15 seq + c=10/25/50 bursts | 3.55 ms avg seq; 425.9 req/s at c=50 (0% err) | **VERIFIED** | `scripts/benchmarks/results/http-db-results.json` | **8 / 10** |
| SSR Public Discovery (`/?landing=true`) | 10 seq + c=10/25/50 bursts | 431.65 ms avg seq; 40.9 req/s at c=50 (0% err) | **VERIFIED** | `scripts/benchmarks/results/http-db-results.json` | **7 / 10** |
| PostgreSQL Index Scan Execution | `messes` & `meal_entries` | 0.093 ms (`messes`), 1.362 ms (`meal_entries`) | **VERIFIED** | Supabase MCP `EXPLAIN (ANALYZE, BUFFERS)` | **9 / 10** |
| Server IST Cutoff Validation | 1,000 calls × 5 runs | 96.60 ms avg (10,352 ops/sec) | **VERIFIED** | `scripts/benchmarks/results/cutoff-offline-results.json` | **8 / 10** |
| Sliding-Window Rate Limiter | 5,000 checks × 5 runs | 9.59 ms avg (521,624 ops/sec) | **VERIFIED** | `scripts/benchmarks/results/cutoff-offline-results.json` | **7 / 10** |
| Offline Skip Queue Sync & Pruning | 200 items (100 expired, 100 valid) | 38.12 ms avg, 100 synced, 100 pruned | **VERIFIED** | `scripts/benchmarks/results/cutoff-offline-results.json` | **9 / 10** |
| Automated Domain & Live RLS Suite | 7 test scripts (`npm test`) | 7/7 scripts passed (100%) | **VERIFIED** | `scripts/run-all-tests.ts` execution output | **8 / 10** |
| Production Traffic / Active Users / E2E Cron at 5k DB | Live production traffic & 5k DB batch | Not measured / not executed | **NOT VERIFIED** | Explicitly excluded to avoid altering prod DB | **N/A** |
