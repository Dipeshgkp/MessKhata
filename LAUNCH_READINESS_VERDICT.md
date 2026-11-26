# MessKhata Day-1 Production Launch Readiness Verdict

**Verdict Date:** 2026-11-26  
**Auditor:** Principal Release Engineer & Product Launch Gatekeeper  
**Evaluation Target:** MessKhata (Next.js 16.4 PWA + Live Supabase `yretalzkpifbptnibopj`)  
**Strict Mandate:** Zero code or database modifications during evaluation. Strict, uncompromised Go / No-Go launch decision.

---

# **FINAL VERDICT: NO-GO (FIX BLOCKERS FIRST)**

> ### Gatekeeper Statement
> While MessKhata has an exceptionally strong foundation—**100% live Supabase RLS security, zero database leakage, flawless integer-paise billing math, and passing production builds**—it is **NOT ready to hand over to real Indian mess owners and students today**. 
> 
> Real users on Day 1 will encounter **4 critical blockers**:
> 1. Clicking **"Enter Mess"** on the homepage navigates to the `/design` component showcase instead of the join storefront.
> 2. Mistyping a mess URL silently defaults to Pune's Annapurna Tiffin instead of showing a 404 / "Mess Not Found".
> 3. Public screens leak internal demo buttons and alerts (`(Demo OTP: 123456)`, `Quick fill Demo Student Email`, and Postgres `Row Level Security (RLS)` notices).
> 4. Supabase's default email provider caps signups at 3–4 emails/hour, causing the 5th real student on Day 1 to fail with rate limit errors unless Custom SMTP is connected.
> 
> These blockers are quick 15-minute fixes, but launching before addressing them will cause student churn and owner support calls on Day 1.

---

## 1. 8-Gate Launch Scorecard

| Gate | Area | Status | Concrete Evidence & Verification |
| :--- | :--- | :---: | :--- |
| **Gate 1** | **Zero-Mock & Live Database Integrity** | **WARN** | **Passed Database Checks:** 13/13 tables active in Supabase `public` schema. Live meal slots, plans, portions, and memberships fetched dynamically via Supabase client and Server Actions. Zero synthetic `[QA-200]` or `[QA-100]` rows in live DB.<br>**Warning:** `app/join/[slug]/page.tsx` still contains a hardcoded fallback to static Mess A if the query returns empty, preventing a clean 404. |
| **Gate 2** | **Real Customer & Owner Day-1 Journey** | **FAIL** | **Blocking Defect:** On `/` (Homepage), entering join code `ANNAP1` and clicking **"Enter Mess"** redirects users to `/design` (Design System Showcase) instead of `/join/annapurna-tiffin` (`app/page.tsx:274`). Real students cannot join from the homepage search.<br>**Mobile Flow:** New owner setup wizard on 360px has horizontal layout overflow (`scrollWidth: 364px` vs `clientWidth: 360px`). |
| **Gate 3** | **Real-World Money & Ledger Accuracy** | **PASS** | **Passed 100%:** Integer-paise domain math verified in `scripts/test-billing.ts`. Pay-per-meal (Half ₹60, Full ₹80, Chicken ₹120 minus skips), Monthly Flat (₹2,800 pro-rated, pause deduction, 5-skip cap), and partial UPI cash payments match expected running balances to the exact single paise with zero floating-point drift. |
| **Gate 4** | **Server-Side Security & Multi-Tenant Isolation** | **PASS** | **Passed 100%:** `rowsecurity = true` on 100% (13/13) of tables. 33 RLS policies enforce owner-tenant and student isolation. Direct API queries by unauthenticated clients or cross-tenant users return 0 rows. Meal skip cutoff enforces server-side `Asia/Kolkata` time and blocks late skips regardless of client device clock manipulation. |
| **Gate 5** | **Production Environment & Auth Readiness** | **FAIL** | **Critical Auth Blockers:**<br>1. `.env.local` has `NEXT_PUBLIC_ENABLE_DEMO_PERSONAS=true`, exposing "Instant Testing Personas" and "Quick fill Demo Email".<br>2. `/login` success alert leaks `(Demo OTP: 123456)`.<br>3. Supabase default built-in auth rate limit (3 emails/hr) will crash student onboarding without custom SMTP configured. |
| **Gate 6** | **360px Indian Smartphone UX & Copy Polish** | **WARN** | **Issues Identified:**<br>1. `/owner/setup` top bar overflows by 4px (`scrollWidth: 364px`) on 360px width.<br>2. Unicode emojis in `lib/domain/billing.ts` (`💳`, `💰`) and `✓` in `/customer/today`.<br>3. Technical developer jargon in public footers (`"Secure Row Level Security (RLS) isolation enforced"`).<br>4. Secondary links have sub-44px tap targets. |
| **Gate 7** | **PWA Installability & Low-Network Resilience** | **PASS** | **Passed 100%:** `/manifest.json`, `/icons/icon-192.png`, `/icons/icon-512.png`, and `/apple-touch-icon.png` return HTTP 200 with exact PNG dimensions. Offline service worker caches core shell and offline skip queueing is wired cleanly. |
| **Gate 8** | **Automated Cron & Maintenance Jobs** | **PASS** | **Passed 100%:** `/api/cron/daily-maintenance` handles 14-day rolling meal window extension and midnight ledger reconciliation. Protected by `CRON_SECRET` authorization header. Fully documented for Vercel Cron and `pg_cron` in `docs/DEPLOYMENT.md`. |

---

## 2. Must-Fix Blockers Before Launch

### Blocker 1: Homepage "Enter Mess" Links to `/design`
- **File**: `app/page.tsx` (Line 274)
- **Why It Breaks Day 1**: When a student receives a mess code (e.g., `ANNAP1`) and types it into the homepage search bar, clicking "Enter Mess" takes them to the developer UI Showcase (`/design`) instead of the mess storefront (`/join/annapurna-tiffin`). The student gets stranded.
- **Fix**: Change `<Link href="/design">` to `<Link href={`/join/${searchedMess.slug}`}>`.

### Blocker 2: Invalid Mess Slugs Silently Fall Back to Annapurna Tiffin
- **File**: `app/join/[slug]/page.tsx`
- **Why It Breaks Day 1**: If a student mistypes a mess link (e.g. `/join/shiv-shakti` instead of `/join/shiv-shakti-bhojanalay`), the page silently loads Annapurna Tiffin (`ANNAP1`) in Pune. The student joins and pays the wrong mess owner.
- **Fix**: Check `if (!messData) return <NotFound />` with a friendly "Mess not found. Please verify the join code with your mess owner" notice.

### Blocker 3: Demo Helpers & Demo OTP Leaking into Public Copy
- **Files**: `app/login/page.tsx` (Line 79), `app/join/[slug]/page.tsx` (Line 349), `.env.local`
- **Why It Breaks Day 1**: Real students see:
  - *"6-digit code sent to rahul@... (Demo OTP: 123456)"* on `/login`.
  - *"Quick fill Demo Student Email"* button on the public join screen.
  - Owners and students will assume the application is fake or insecure.
- **Fix**: 
  - Change message to `"6-digit verification code sent to ${cleanEmail}. Please check your inbox."`
  - Guard the demo button with `process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS === 'true'`.
  - Set `NEXT_PUBLIC_ENABLE_DEMO_PERSONAS=false` in production environment.

### Blocker 4: 4px Mobile Header Overflow on `/owner/setup` (360px Viewport)
- **File**: `app/owner/setup/page.tsx`
- **Why It Breaks Day 1**: On entry-level Android devices (360px width), the right-side action buttons ("QR Standee" + "Settings") push the document width to 364px, causing accidental horizontal page shifting while the owner fills out their schedule.
- **Fix**: Add `overflow-x-hidden` or shorten action button labels on `< sm` viewports.

---

## 3. 5-Minute Manual Checklist for You (Human Steps)

Before inviting the first real mess owner to create their account, complete these manual steps:

### 1. Supabase Auth: Connect Custom SMTP (CRITICAL)
- **Where**: Supabase Dashboard -> **Authentication** -> **Email Settings** -> **SMTP Settings**.
- **Action**: Enable Custom SMTP using Resend, SendGrid, Brevo, or AWS SES.
- **Why**: Supabase's built-in email service is limited to **3 emails per hour**. Without custom SMTP, your 4th customer or owner login attempt will fail with `429 Too Many Requests`.

### 2. Supabase Auth: Configure Site URL & Redirect URLs
- **Where**: Supabase Dashboard -> **Authentication** -> **URL Configuration**.
- **Action**:
  - **Site URL**: Set to your production URL (e.g., `https://messkhata.vercel.app` or your custom domain).
  - **Redirect URLs**: Add `https://<your-domain>/**` and `http://localhost:3000/**`.
- **Why**: If not set, magic link emails will redirect users to `localhost` instead of your live website.

### 3. Vercel: Set Production Environment Variables
- **Where**: Vercel Dashboard -> Project Settings -> **Environment Variables**.
- **Action**:
  - `NEXT_PUBLIC_SUPABASE_URL`: `https://yretalzkpifbptnibopj.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: `sb_publishable_sFq0CamcR4oySNV0-he7hA_vsVnK6yv`
  - `SUPABASE_SERVICE_ROLE_KEY`: Your secret key (do NOT expose on client)
  - `CRON_SECRET`: Generate a random 32-character secret string
  - `NEXT_PUBLIC_ENABLE_DEMO_PERSONAS`: Set to `false`

### 4. Vercel Cron: Activate Midnight Maintenance Job
- **Where**: Vercel Dashboard -> Settings -> **Cron Jobs** (or verify `vercel.json`).
- **Action**: Ensure a daily GET request is scheduled at `00:05 IST` to `/api/cron/daily-maintenance` with header `Authorization: Bearer <CRON_SECRET>`.
- **Why**: This job extends the 14-day rolling meal booking window and finalizes nightly billing balances.

### 5. Personal Mobile Smoke Test (On Your Phone)
- Open your live site URL on your personal mobile browser:
  1. Go to `/login` and request an Email OTP to your own email address.
  2. Verify the email arrives in your inbox within 15 seconds.
  3. Enter the 6-digit code and verify you land cleanly on `/onboarding/profile`.
  4. Verify no buttons wrap or shift horizontally.

---

### Summary Recommendation
Fix Blockers 1, 2, and 3 in the codebase and connect Custom SMTP in Supabase. Once those 4 items are in place, MessKhata will be an immediate **`GO FOR PILOT LAUNCH`**.
