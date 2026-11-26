# MessKhata Honest Project Status & Forensic Readiness Audit
**Date:** November 26, 2026  
**Auditor:** Independent Release Auditor  
**Audit Standard:** Anti-Hallucination, End-to-End Execution Verification (UI -> Server Action -> Database / RLS)  
**Repository:** `c:\Users\dpyad\Desktop\Mess 2`  
**Supabase Database ID:** `yretalzkpifbptnibopj` (AWS `ap-southeast-1`)

---

## EXECUTIVE SUMMARY
This report provides a strict, non-sugarcoated forensic audit of MessKhata. A feature is marked **DONE** only if it executes end-to-end with real user data against live PostgreSQL tables. If a screen uses fallback dummy data, mock IDs, uncalled server actions, or bypasses authentication, it is identified below with exact file paths and line numbers.

---

## 1. TRULY COMPLETED (100% WIRED & VERIFIED)
*These features are completely wired from the frontend UI to live Supabase database tables with active Row-Level Security (RLS), input validation, and zero reliance on mock data.*

| Feature / Flow | Frontend Component | Server Action / API Handler | Supabase Table / RPC | Verification Notes |
|---|---|---|---|---|
| **Support & Grievance Desk** | `app/support/page.tsx` | `app/actions/support.ts` (`submitSupportTicketAction`) | `public.support_tickets` | Generates `MK-XXXX` ticket code, validates via Zod, checks honeypot, inserts into DB with public INSERT RLS, and dispatches via Resend API if keys exist. |
| **Storefront Mess Lookup & Join Submission** | `app/page.tsx`, `app/join/[slug]/page.tsx` | `app/actions/customerActions.ts` (`submitJoinRequestAction`) | `public.messes`, `public.memberships` | Queries published messes by join code or slug; upserts pending membership with plan ID, portion choices, and notes with `onConflict: "mess_id,customer_id"`. |
| **Owner Menu Publishing & Custom Specials** | `app/owner/menu/page.tsx` | Direct Supabase Client Upsert (`handlePublishMenu`) | `public.menus`, `public.portion_types` | Upserts daily lunch and dinner items into `menus` with `is_published: true` and active `enabled_custom_portion_ids` UUID array. |
| **Custom Portion Pricing & Thali Options** | `app/owner/setup/page.tsx`, `app/owner/settings/page.tsx` | `app/actions/ownerActions.ts` (`saveMessPortionsAction`) | `public.portion_types` | Saves base (`Half Diet`, `Full Diet`) and custom options (`Chicken Thali`, `Paneer Special`) with `is_custom` boolean flag and integer paise. |
| **Storage Bucket Security & Path Scoping** | `app/owner/settings/page.tsx` | Supabase Storage Client (`upload`) | `storage.objects`, `storage.buckets` | Storage RLS strictly restricts uploads/updates/deletions to `(storage.foldername(name))[1] = mess_id` where `owner_id = auth.uid()`. Rejects files > 2MB or non-image MIME types. |
| **Owner Holiday & Kitchen Shutdown** | `app/owner/holidays/page.tsx` | `app/actions/ownerActions.ts` (`addMessHolidayAction`) | `public.holidays`, `public.meal_entries` | Inserts holiday row into `holidays` and automatically batch-updates all active `meal_entries` for that date to `status = 'skipped'` with audit note. |
| **Owner Membership Approval & Schedule Generation** | `app/owner/members/page.tsx` | `app/actions/ownerActions.ts` (`approveMembershipAction`) | `public.memberships`, RPC `generate_membership_meal_entries` | Sets `memberships.status = 'approved'` and executes PostgreSQL RPC `generate_membership_meal_entries` to provision 14 days of expected plates. |
| **Owner Post-Cutoff Kitchen Override** | `app/owner/kitchen/page.tsx` | `app/actions/ownerActions.ts` (`recordKitchenOverrideAction`) | `public.meal_entries` | Updates attendance status (`expected`, `eaten`, `skipped`, `no_show`) with mandatory audit reason note and `source: "owner"`. |
| **Owner Walk-In Guest Entry** | `app/owner/kitchen/page.tsx` | `app/actions/ownerActions.ts` (`recordWalkInMealAction`) | `public.meal_entries` | Inserts immediate consumed meal plate with `source = 'owner'`, `status = 'eaten'`, and payment audit note (`Cash` / `UPI`). |
| **Owner Payment Collection Recording** | `app/owner/dues/page.tsx`, `app/owner/members/[id]/page.tsx` | `app/actions/ownerActions.ts` (`recordPaymentAction`) | `public.ledger_entries` | Inserts immutable double-entry ledger row (`type = 'payment'`) with exact integer paise and payment mode. |
| **User Data Erasure Check (DPDP Act)** | `app/customer/account/page.tsx` | `app/actions/customerActions.ts` (`requestAccountDeletionAction`) | `public.memberships`, `public.ledger_entries`, `public.profiles` | Verifies user balance across all memberships. Rejects deletion if dues > ₹0; records `DELETION_REQUESTED_BY_USER` in profile if balance is zero. |
| **Mess Deletion Check (Owner)** | `app/owner/settings/page.tsx` | `app/actions/ownerActions.ts` (`requestMessDeletionAction`) | `public.messes`, `public.memberships` | Verifies zero active student memberships before unpublishing mess and setting status to `DELETION_ARCHIVE_REQUESTED`. |

---

## 2. NOT COMPLETED (MISSING, STUBBED, OR MOCKED)
*These features appear in the UI or codebase but are fundamentally incomplete, rely on mock fallback data, or fail to persist to the database.*

### 2.1 Customer Today Screen Skip & Portion Toggles (`app/customer/today/page.tsx`)
- **Problem**: In [app/customer/today/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/customer/today/page.tsx#L31-L33), the page imports `toggleMealSkipAction` and `changeMealPortionAction` from [app/actions/mealActions.ts](file:///c:/Users/dpyad/Desktop/Mess%202/app/actions/mealActions.ts).
- **Forensic Discovery**: `app/actions/mealActions.ts` lines 20-104 do **NOT** query or update Supabase at all! It only validates cutoffs in-memory and returns `{ success: true, newStatus: ... }`. The actual meal row in `public.meal_entries` is never modified when a student clicks "Skip Meal" or toggles "Half/Full Diet" on `/customer/today`.
- **Hardcoded State**: The meals array on line 124 is initialized with dummy string IDs `"entry-lunch"` and `"entry-dinner"` instead of live UUIDs from Supabase.
- **Hardcoded Membership ID**: Lines 89 and 102 query `.eq("membership_id", "a4000000-0000-0000-0000-000000000001")` (hardcoded to seed user Rahul Sharma).

### 2.2 Kitchen Attendance Taps & Bulk Actions (`app/owner/kitchen/page.tsx`)
- **Problem**: Lines 227-255 in [app/owner/kitchen/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/owner/kitchen/page.tsx#L227-L255):
  - `handleToggleEaten` (1-Tap Mark Eaten button)
  - `handleMarkNoShow` (Mark No-Show button)
  - `handleBulkMarkEaten` ("Mark All Remaining Expected as Eaten" sticky button)
- **Forensic Discovery**: All three handlers **only call `setMeals(...)` in local React state**! They do not invoke any server action or write to `meal_entries`. If the kitchen owner refreshes the page, all tapped attendance statuses revert back. Only the modal overrides (`recordKitchenOverrideAction`) and walk-ins (`recordWalkInMealAction`) persist to Supabase.
- **Hardcoded Seed Fallback**: Line 53 defines `SEED_KITCHEN_MEALS` (8 synthetic members: Rahul, Amit, Vikram, Sneha, Pratik, Aditya, Pooja, Walk-in) which populates the dashboard on cold start.

### 2.3 Member Rejection & Removal (`app/owner/members/page.tsx` & `[id]/page.tsx`)
- **Problem**: In [app/owner/members/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/owner/members/page.tsx#L241-L247), `handleConfirmReject` only filters the rejected applicant out of the local React state array (`setMembers`). It never calls a server action to set `memberships.status = 'rejected'` in Supabase.
- **Problem**: In [app/owner/members/[id]/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/owner/members/%5Bid%5D/page.tsx#L186-L191), `handleConfirmRemove` only executes `setStatus("former")` in local state; it does not update Supabase `memberships.status = 'left'`.

### 2.4 Customer "I Have Paid" Self-Report Flow (`app/customer/passbook/page.tsx`)
- **Problem**: Lines 207-226 in [app/customer/passbook/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/customer/passbook/page.tsx#L207-L226):
  `handleNotifyOwner` creates an in-memory object `pendingPaymentItem: LedgerItem = { id: 'self-...', ... }` and prepends it to `data.ledger` in React state. It does not insert into any `payment_claims` table or create an unverified transaction in `ledger_entries` in Supabase.

### 2.5 Cancel Pending Join Request (`app/customer/pending/page.tsx`)
- **Problem**: Lines 55-60 in [app/customer/pending/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/customer/pending/page.tsx#L55-L60):
  `handleConfirmCancel` only deletes keys from `localStorage` (`localStorage.removeItem(...)`) and redirects to `/`. The pending row in Supabase `memberships` table is never deleted or cancelled.

### 2.6 Hardcoded Standee Print Page (`app/owner/standee/page.tsx`)
- **Problem**: Lines 20-23 in [app/owner/standee/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/owner/standee/page.tsx#L20-L23) hardcode:
  `messName = "Annapurna Tiffin & Mess"`, `joinCode = "ANNAP1"`, `address = "Lane 4, Near MIT..."`. It does not dynamically load the logged-in owner's mess name, code, or address.

### 2.7 Missing Protected Route Middleware (`middleware.ts`)
- **Problem**: There is **no Next.js middleware file (`middleware.ts`)** in the repository.
- **Forensic Discovery**: Routes like `/owner/kitchen`, `/owner/members`, `/owner/dues`, `/owner/settings`, `/customer/today`, and `/customer/passbook` do not check for an active Supabase session before rendering. Any visitor can type these URLs in their browser and see the screens populated with fallback seed data without signing in.

---

## 3. PENDING (PARTIALLY DONE OR BLOCKED ON CONFIG/ENV)
*Features whose code is written and functional in local dev, but are blocked or inert in production until external credentials or schedules are configured.*

| Feature | File / Route | Blocking Dependency | Impact if Unconfigured |
|---|---|---|---|
| **Automated Nightly Cron Job** | `app/api/cron/daily-maintenance/route.ts` | `CRON_SECRET` & External Cron Runner (Vercel Cron / pg_cron) | 14-day rolling meal entries will not auto-generate nightly; consumed meals will not auto-post charges to `ledger_entries` at midnight. |
| **Instant Support Email Forwarding** | `app/actions/support.ts` | `RESEND_API_KEY` & `SUPPORT_FORWARD_EMAIL` | Support tickets save into Supabase `support_tickets`, but no email notification is sent to your personal inbox. |
| **Real Email OTP Delivery** | `app/login/page.tsx` | Supabase Custom SMTP (Resend / AWS SES / Brevo) | Supabase default free email service enforces a strict rate limit of **3 emails per hour**. Real users attempting to log in will receive `over_email_send_rate_limit` errors. |
| **Weekly Menu Templates** | `app/owner/menu/page.tsx` | Browser `localStorage` | "Save Week as Template" and "Apply Template" store data in the owner's single browser device `localStorage`. Templates cannot sync across multiple devices or co-owners. |
| **Offline Skip Queue Sync** | `lib/offline/skipQueue.ts` | Online reconnection event | Queue correctly stores offline skips in `localStorage`, but requires the user to keep the tab open until network reconnects. |

---

## 4. WORKING VS. NOT WORKING FUNCTIONS & BUTTONS (EVIDENCE TABLE)

### 4.1 Authentication & Profile
| Function / Control | Route / File | Status | Exact Forensic Reason |
|---|---|---|---|
| **Email OTP Login** | `/login` (`app/login/page.tsx`) | `PENDING` | Works via `supabase.auth.signInWithOtp`, but blocked in real-world use by Supabase free tier 3 emails/hr rate limit. |
| **Password Login** | `/login` (`app/login/page.tsx`) | `WORKING` | Authenticates against `supabase.auth.signInWithPassword` cleanly without email rate limits. |
| **Magic Link Login** | `/login` (`app/login/page.tsx`) | `PENDING` | Same as OTP; blocked by default email rate limits. |
| **First-Time Profile Onboarding** | `/onboarding/profile` (`page.tsx`) | `WORKING` | Validates with Zod, updates `profiles` table in Supabase, and routes by role. |
| **Sign Out** | `/customer/account`, `/login` | `WORKING` | Calls `supabase.auth.signOut()` and redirects to `/login`. |
| **Protected Route Server Redirects** | App-wide | `NOT WORKING` | No `middleware.ts` exists. Unauthenticated users can load owner and customer portals directly. |

### 4.2 Public & Join
| Function / Control | Route / File | Status | Exact Forensic Reason |
|---|---|---|---|
| **Mess Code Lookup (Hero)** | `/` (`app/page.tsx:104`) | `WORKING` | Queries `public.messes` where `join_code = code` and displays verified mess card. |
| **Submit Join Request** | `/join/[slug]` (`app/actions/customerActions.ts`) | `WORKING` | Inserts into `public.memberships` with status `pending`, selected plan, and default portions. |
| **Duplicate Join Prevention** | `/join/[slug]`, `app/actions/customerActions.ts` | `WORKING` | Enforced at DB level via `onConflict: "mess_id,customer_id"`. Client-side also checks localStorage. |
| **Cancel Pending Join Request** | `/customer/pending` (`page.tsx:55`) | `NOT WORKING` | Only clears `localStorage`. Does not delete or cancel the row in Supabase `memberships`. |

### 4.3 Owner Setup & Configuration
| Function / Control | Route / File | Status | Exact Forensic Reason |
|---|---|---|---|
| **5-Step Setup Wizard** | `/owner/setup` (`app/actions/ownerActions.ts`) | `WORKING` | Validates slots, portions, plans, and upserts into `messes` and `portion_types`. |
| **+ Add Custom Option (Special Thalis)** | `/owner/setup`, `/owner/settings` | `WORKING` | Adds custom portion rows (e.g. Chicken Thali ₹120) with `is_custom = true` to `portion_types`. |
| **Save Mess Settings** | `/owner/settings` (`app/actions/ownerActions.ts`) | `WORKING` | Updates name, phone, address, UPI ID, and portion prices in `messes` and `portion_types`. |
| **UPI QR Image Upload** | `/owner/settings` (`page.tsx:141`) | `WORKING` | Validates max 2MB, png/jpeg/webp, and uploads into scoped mess folder in `mess-assets` bucket. |
| **Printable Table Standee** | `/owner/standee` (`page.tsx:20`) | `NOT WORKING` | Renders a printable page, but hardcodes "Annapurna Tiffin" and "ANNAP1" instead of the active mess. |
| **Holidays Add & Delete** | `/owner/holidays` (`app/actions/ownerActions.ts`) | `WORKING` | Inserts into `holidays`, deletes via Supabase client, and auto-skips meals in `meal_entries`. |

### 4.4 Menu & Specials
| Function / Control | Route / File | Status | Exact Forensic Reason |
|---|---|---|---|
| **Publish Daily Menu** | `/owner/menu` (`page.tsx:253`) | `WORKING` | Upserts daily lunch and dinner items and `enabled_custom_portion_ids` into `menus`. |
| **Copy Yesterday's Menu** | `/owner/menu` (`page.tsx:212`) | `WORKING` | Copies previous day's items into the selected date in React state (saved on Publish). |
| **Save / Apply Week Template** | `/owner/menu` (`page.tsx:234`) | `WORKING (LOCAL)` | Works via `localStorage`, but cannot sync across different devices or co-owners. |
| **Daily Toggle for Custom Specials** | `/owner/menu` (`page.tsx:275`) | `WORKING` | Toggles special thalis on/off per day and stores enabled IDs in `menus.enabled_custom_portion_ids`. |
| **Student Opt-in to Special Feast** | `/customer/today` (`app/actions/customerActions.ts`) | `NOT WORKING` | Server action is coded, but `/customer/today` passes mock ID `"entry-dinner"` instead of a real DB UUID. |

### 4.5 Daily Operations & Cutoffs
| Function / Control | Route / File | Status | Exact Forensic Reason |
|---|---|---|---|
| **Student Skip Meal Toggle** | `/customer/today` (`page.tsx:238`) | `NOT WORKING` | Calls `mealActions.ts` which has **no Supabase update queries**; only updates in-memory React state. |
| **Student Half/Full Diet Switch** | `/customer/today` (`page.tsx:248`) | `NOT WORKING` | Same as skip: calls `mealActions.ts` without Supabase persistence. |
| **Server-Side Asia/Kolkata Cutoff** | `app/actions/customerActions.ts`, `mealActions.ts` | `WORKING` | Enforces server-side IST cutoff clock using `Intl.DateTimeFormat`. Rejects late skips. |
| **Multi-Day Vacation Pause** | `/customer/today` (`app/actions/customerActions.ts`) | `WORKING (PARTIAL)` | Server action writes to `pauses` and updates `meal_entries`, but UI hardcodes Rahul's membership ID. |
| **Kitchen Headcount KPIs** | `/owner/kitchen` (`lib/domain/kitchen.ts`) | `WORKING` | Pure mathematical calculation of full, half, custom, and skipped plates. |
| **1-Tap Mark Eaten (Kitchen)** | `/owner/kitchen` (`page.tsx:227`) | `NOT WORKING` | Only updates React state (`setMeals`); does not persist to Supabase `meal_entries`. |
| **1-Tap Mark No-Show (Kitchen)** | `/owner/kitchen` (`page.tsx:240`) | `NOT WORKING` | Only updates React state (`setMeals`); does not persist to Supabase `meal_entries`. |
| **Mark All Expected as Eaten** | `/owner/kitchen` (`page.tsx:247`) | `NOT WORKING` | Only updates React state (`setMeals`) with a 5s undo timer; does not persist to Supabase. |
| **+ Add Walk-in Guest Plate** | `/owner/kitchen` (`app/actions/ownerActions.ts`) | `WORKING` | Inserts consumed meal record into `meal_entries` with payment audit note. |
| **Post-Cutoff Override with Reason** | `/owner/kitchen` (`app/actions/ownerActions.ts`) | `WORKING` | Updates `meal_entries` with audit note, status, and `source: "owner"`. |
| **Cook Slip WhatsApp Copy & Print** | `/owner/kitchen` (`CookSlipModal.tsx`) | `WORKING` | Copies plain-text cook slip to clipboard and triggers `window.print()`. |

### 4.6 Khata Billing & Passbook
| Function / Control | Route / File | Status | Exact Forensic Reason |
|---|---|---|---|
| **Integer-Paise Financial Math** | `lib/domain/billing.ts`, `currency.ts` | `WORKING` | Pure functions for Pay-per-meal, flat monthly pro-rating, and skip credits with 0 rounding errors. |
| **Record Payment (Dues Screen)** | `/owner/dues` (`app/actions/ownerActions.ts`) | `WORKING` | Inserts double-entry row into `ledger_entries` and updates dues balance. |
| **Export Dues CSV** | `/owner/dues` (`page.tsx:345`) | `WORKING` | Generates RFC 4180 compliant CSV in browser memory and downloads file. |
| **WhatsApp Due Reminder Deep Link** | `/owner/dues` (`lib/domain/billing.ts`) | `WORKING` | Generates pre-filled `https://wa.me/<phone>?text=...` link with exact due balance. |
| **Passbook Balance & Filters** | `/customer/passbook` (`page.tsx`) | `WORKING` | Queries `ledger_entries` from Supabase and computes live net balance. |
| **Show UPI QR Modal** | `/customer/passbook` (`page.tsx`) | `WORKING` | Displays owner's live UPI QR image or fallback dynamic UPI QR link. |
| **"I Have Paid" Self-Report Flow** | `/customer/passbook` (`page.tsx:207`) | `NOT WORKING` | Only updates local React state; does not record an unverified claim in Supabase. |
| **Download Passbook Statement** | `/customer/passbook` (`page.tsx:233`) | `WORKING` | Generates and downloads customer CSV statement via Blob URL. |

### 4.7 Automation, PWA & Support
| Function / Control | Route / File | Status | Exact Forensic Reason |
|---|---|---|---|
| **Daily Maintenance Cron Job** | `/api/cron/daily-maintenance` | `PENDING` | Code is written and tested, but blocked until an external cron runner triggers it daily with `CRON_SECRET`. |
| **Notification Drawer** | `components/layout/NotificationDrawer.tsx` | `WORKING (POLLING)` | Fetches from `notifications` table on drawer open; does not use live WebSocket subscriptions. |
| **Offline Skip Queue** | `lib/offline/skipQueue.ts` | `WORKING` | Stores pending skip actions in `localStorage` and replays on network online event. |
| **Support & Grievance Contact** | `/support` (`app/actions/support.ts`) | `WORKING` | Inserts into `support_tickets` with RLS; sends Resend email if keys configured. |

---

## 5. WHAT ANTIGRAVITY CANNOT DO (TECHNICAL & ACCESS LIMITATIONS)
*As an AI coding agent operating inside this workspace, I have structural and security limitations. I cannot perform the following actions:*

1. **Cannot Access External Web Dashboards**: I cannot open, navigate, or click inside your personal accounts on **Supabase Dashboard**, **Vercel Console**, **Resend Dashboard**, **Cloudflare**, or **Domain Registrars**.
2. **Cannot Configure DNS Records**: I cannot set up MX, SPF, DKIM, or DMARC records on your domain (`messkhata.in`) to verify email sending domains.
3. **Cannot Test Physical Mobile Telecom Delivery**: I cannot receive SMS verification codes or WhatsApp push notifications on a physical smartphone over real cellular networks (Jio, Airtel, Vi).
4. **Cannot Execute Real Financial Transactions**: I cannot test live UPI payments (PhonePe, Google Pay, Paytm) over the NPCI banking network or verify bank account credit settlement.
5. **Cannot Connect Physical Hardware**: I cannot plug into or trigger a physical receipt printer or thermal printer to test physical cook slip or A4 standee prints.
6. **Cannot Verify Real-World Usability with Mess Cooks**: I cannot assess whether a mess cook in a noisy, greasy Indian kitchen can comfortably read the cook slip or tap the tablet without accidental double-clicks.

---

## 6. WHAT YOU (THE USER) MUST DO MANUALLY BEFORE LAUNCH

Follow this checklist before sharing MessKhata with your first mess owner:

### Step 1: Configure Custom SMTP (Fix Login Rate Limits)
*Crucial: Default Supabase email allows only 3 emails/hour. You will get locked out during real student testing without this.*
1. Go to **Supabase Dashboard** -> Select Project `yretalzkpifbptnibopj`.
2. Navigate to **Authentication** -> **SMTP Settings** (or **Email Templates**).
3. Enable **Enable Custom SMTP**.
4. Enter SMTP credentials from your email provider (**Resend**, **Brevo**, **SendGrid**, or **AWS SES**):
   - **Sender Email**: `noreply@messkhata.in` (or your verified domain email)
   - **Sender Name**: `MessKhata`
   - **Host**: e.g., `smtp.resend.com`
   - **Port**: `465` or `587`
   - **Username**: `resend` (or provider username)
   - **Password**: `<your-api-key>`
5. Click **Save** and test sending an email.

### Step 2: Set Production Environment Variables on Vercel
1. Go to **Vercel Dashboard** -> Select your `MessKhata` project -> **Settings** -> **Environment Variables**.
2. Add the following keys for **Production**:
   - `NEXT_PUBLIC_ENABLE_DEMO_PERSONAS`: `false`
   - `CRON_SECRET`: Generate a random 32-character string (e.g. `openssl rand -hex 16`).
   - `RESEND_API_KEY`: Your Resend API key (`re_...`) for support ticket notifications.
   - `SUPPORT_FORWARD_EMAIL`: Your personal email address where support grievances should land.
3. Redeploy the latest commit so these variables take effect.

### Step 3: Schedule the Daily Maintenance Cron Job
1. In your hosting platform (**Vercel** or an external service like **cron-job.org** / **Upstash**):
2. Schedule a `GET` request every day at **00:05 IST** (which is `18:35 UTC`):
   - **Target URL**: `https://messkhata.in/api/cron/daily-maintenance`
   - **Header**: `Authorization: Bearer <CRON_SECRET_VALUE>`
3. Trigger it once manually and verify it returns HTTP `200` with `extendedMembershipsCount`.

### Step 4: Verify Live Support Email Forwarding
1. Open `https://messkhata.in/support` on your phone.
2. Submit a test inquiry with your own name and phone number.
3. Check your personal inbox (`SUPPORT_FORWARD_EMAIL`) to verify the formatted HTML email arrived.
4. Hit **Reply** in your email client and verify the reply address is populated with the sender's email.

### Step 5: Test Real User Journey on a Physical Smartphone (360px)
1. Open Chrome/Safari on your mobile phone on cellular data (4G/5G).
2. Open `https://messkhata.in/login`. Request an OTP to your real email.
3. Verify the 6-digit OTP arrives in your inbox within 10 seconds and successfully logs you in.
4. Complete onboarding at `/onboarding/profile`.
5. Join a mess using code `ANNAP1` and verify the pending approval screen renders with zero horizontal overflow.
