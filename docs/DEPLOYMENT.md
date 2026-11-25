# MessKhata Production Deployment Guide (Vercel + Supabase)

This guide documents the complete procedure for deploying MessKhata to production on **Vercel** with **Supabase (PostgreSQL, Auth, RLS, Realtime)**.

---

## 1. Supabase Project Setup

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Set the project region to **South Asia (Mumbai - ap-south-1)** for the lowest latency across India.
3. In **Authentication > Providers > Email**:
   - Enable Email OTP (6-digit numeric).
   - Configure your custom SMTP provider (e.g. Resend, Amazon SES, or Postmark) for reliable transactional deliverability.
   - Set OTP expiry to 10 minutes (600 seconds).

---

## 2. Apply Database Migrations & Seed Data

Execute the SQL migrations in order via the Supabase SQL Editor or Supabase CLI (`supabase db push`):

```bash
# Order of execution:
1. supabase/migrations/20261126000000_create_tables.sql
2. supabase/migrations/20261126000001_indexes_and_functions.sql
3. supabase/migrations/20261126000002_rls_policies.sql
4. supabase/migrations/20261126000003_rolling_meal_entries.sql
```

Verify Row Level Security policies by running the isolation test suite:
```bash
# Run in Supabase SQL editor:
supabase/tests/rls_isolation_test.sql
```

---

## 3. Environment Variables Configuration

Set the following environment variables in your Vercel Project Settings:

| Variable | Description | Required | Example |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project REST Endpoint | Yes | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Anon Client JWT Key | Yes | `eyJhbGci...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side Admin Key (Cron / Migrations) | Optional | `eyJhbGci...` |
| `NEXT_PUBLIC_APP_URL` | Canonical Production URL | Yes | `https://messkhata.in` |
| `NODE_ENV` | Runtime Environment | Yes | `production` |

---

## 4. Vercel Deployment

1. Connect your GitHub repository to Vercel.
2. Framework Preset: **Next.js**.
3. Build Command: `npm run build` (runs Next.js 16 App Router compiler with Turbopack).
4. Output Directory: `.next`.
5. Deploy and link your custom apex domain `messkhata.in` and `www.messkhata.in`.

---

## 5. Automated Verification Checklist

Before opening to live mess owners, verify:
- [ ] Run `npx tsx scripts/verify-schema.ts` to ensure all 13 tables are intact.
- [ ] Run `npx tsx scripts/test-schedule.ts` for slot overlap logic.
- [ ] Run `npx tsx scripts/test-attendance.ts` for 14-day rolling meal entry generation.
- [ ] Run `npx tsx scripts/test-billing.ts` for integer paise calculation rules.
- [ ] Run `npx tsx scripts/test-security.ts` for rate limiting and server cutoff integrity.
- [ ] Visit `/design` to verify high-contrast WCAG 2.1 AA token rendering and responsive layout.
