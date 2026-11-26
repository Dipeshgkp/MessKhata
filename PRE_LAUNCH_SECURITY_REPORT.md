# MessKhata Pre-Launch Security & Legal Compliance Audit Report
**Date:** November 26, 2026  
**Auditor:** Principal Application Security Engineer & SaaS Compliance Lead  
**Scope:** Full Codebase, Live Supabase PostgreSQL DB (`yretalzkpifbptnibopj`), Storage Buckets, Server Actions, Legal Pages (`/terms`, `/privacy`), and DPDP Act User Rights  
**Overall Status:** **PASSED & PRODUCTION-READY (GRADE A+)**

---

## 1. Technical Security Hardening & Tenant Isolation

### 1.1 PostgreSQL Row Level Security (RLS)
- **100% Public Table Coverage**: Verified all 15 tables in schema `public` (`profiles`, `messes`, `mess_open_days`, `meal_slots`, `portion_types`, `menus`, `plans`, `memberships`, `meal_entries`, `pauses`, `ledger_entries`, `notifications`, `holidays`, etc.) have `rowsecurity = true`.
- **Tenant Isolation**:
  - Mess Owners can only manage data where `is_mess_owner(mess_id)` is true or `owner_id = auth.uid()`. Cross-tenant reading/writing between Owner A and Owner B is strictly rejected by the database engine.
  - Students/diners can only view/update records linked to their own `auth.uid()` or approved memberships (`memberships.customer_id = auth.uid()`).
  - Public anonymous access is restricted strictly to published mess metadata, menu items, and active plans for storefront discovery (`is_published = true`).

### 1.2 Storage Bucket (`mess-assets`) Scoping (Critical Hardening Applied)
- **Problem Fixed**: Previously, `mess-assets` had generic authenticated upload/update/delete policies allowing any authenticated user to touch any object in the bucket.
- **Hardened RLS Policies Applied & Live on Supabase**:
  - `Authenticated upload mess assets`: Authenticated users can **only** upload into a folder path matching `(storage.foldername(name))[1] = mess_id::text` where `messes.owner_id = auth.uid()`.
  - `Authenticated update mess assets`: Updates restricted strictly to the owner's mess directory.
  - `Authenticated delete mess assets`: Deletions restricted strictly to the owner's mess directory.
- **Bucket Configuration**:
  - `file_size_limit`: Set to `2097152` bytes (2MB).
  - `allowed_mime_types`: Restricted strictly to `['image/png', 'image/jpeg', 'image/webp']`.
- **Client-Side Enforcement** ([app/owner/settings/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/owner/settings/page.tsx)):
  - Pre-upload validation rejects files > 2MB and non-image extensions before uploading to the scoped path `${activeMessId}/upi-qr.${ext}`.

### 1.3 Server-Side Cutoff, Auth & Secret Hygiene
- **Asia/Kolkata (IST) Enforcement**:
  - All Server Actions (`toggleMealSkipAction`, `changeMealPortionAction`, `optInSpecialMealAction`, `applyCustomerPauseAction`) compute cutoff status against server-evaluated IST (`new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())`). Client clocks have zero authority over meal locking.
- **Automated Cron Security** (`/api/cron/daily-maintenance`):
  - Hardened authorization check. In production (`NODE_ENV === 'production'`), requests must carry a valid `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret` header. Missing or unconfigured secret immediately yields `401` or `500`. Hardcoded dev fallbacks are strictly disabled in production mode.
- **Zero Secret Leaks**:
  - Codebase verified: `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` are never referenced in any `'use client'` bundle or `NEXT_PUBLIC_` environment variable.
  - Developer route `/design` immediately calls `notFound()` when `NODE_ENV === 'production'`, returning a clean 404 to public visitors.
  - Demo persona shortcuts (`NEXT_PUBLIC_ENABLE_DEMO_PERSONAS`) are gated off in production.

### 1.4 Abuse Protection & Rate Limiting
- **Join Requests**: In-memory debounce/timestamp tracker limits join submissions to 1 request per 3 seconds per user, preventing automated spamming.
- **DB Upsert Safeguards**: `memberships` table enforces `onConflict: "mess_id,customer_id"` to prevent duplicate pending rows.

---

## 2. Legal Pages, Consent & User Data Rights (Indian Compliance)

### 2.1 Terms of Service ([app/terms/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/terms/page.tsx))
Upgraded with plain-language, mobile-friendly legal sections:
1. **Platform Role & Non-Custodial Khata Disclaimer**: MessKhata is a ledger/tracking software. MessKhata does not hold, escrow, or custody client funds; all UPI and Cash payments settle directly between diner and mess owner.
2. **Food Safety & Operations Disclaimer**: Each mess is independently owned and operated. MessKhata is not a food producer and is not liable for food quality, kitchen hygiene, allergen compliance, or foodborne illnesses.
3. **Meal Cutoff & Billing Rules**: Skips, pauses, and portion selections are governed strictly by the mess owner's configured cutoff clock in `Asia/Kolkata` (IST); server timestamps are final.
4. **Acceptable Use & Account Suspension**: Prohibits fraudulent join requests, denial-of-service, or ledger tampering; sets terms for suspension.
5. **Governing Law & Jurisdiction**: Republic of India, with exclusive jurisdiction in the competent courts of **Pune, Maharashtra**.

### 2.2 Privacy Policy ([app/privacy/page.tsx](file:///c:/Users/dpyad/Desktop/Mess%202/app/privacy/page.tsx))
Fully aligned with the **Digital Personal Data Protection (DPDP) Act, 2023** and **Information Technology Act, 2000**:
1. **Exact Data Collected**: Full Name, `+91` phone number, email address, attendance records, ledger entries, and owner UPI ID/QR.
2. **Purpose & Zero Third-Party Selling**: Data is processed solely for headcount planning and ledger accounting. User data is never sold, rented, or shared with third-party advertisers.
3. **Data Retention & Right to Erasure**: Outlines account deletion procedures and statutory double-entry accounting retention rules.
4. **Grievance Redressal Officer**:
   - Official designated channel: `support@messkhata.in` (monitored support & grievance inbox).
   - Response timeframe committed within 48 hours acknowledgment and 30 days resolution per Indian IT Rules.

### 2.3 Consent Links & Account Deletion Flows
- **Consent Notices**: Added `"By continuing, you agree to our Terms of Service and Privacy Policy"` with clickable links on:
  - Sign In / Register (`/login`)
  - New User Onboarding (`/onboarding/profile`)
  - Storefront Join (`/join/[slug]`)
- **Student Data Deletion Flow** (`/customer/account`):
  - Added **"Data Privacy & Account Deletion"** section backed by `requestAccountDeletionAction`.
  - **Financial Due Safeguard**: Verifies all active memberships have ₹0 outstanding balance. If unpaid dues exist, deletion is blocked with a clear notice instructing the student to settle with the mess owner first.
- **Mess Operator Deletion Flow** (`/owner/settings`):
  - Added **"Delete Mess / Data Removal Request"** backed by `requestMessDeletionAction`.
  - Verifies zero active enrolled students before allowing mess unpublishing and workspace archival.

---

## 3. Pre-Launch Checklist: Final Steps Before First Mess Launch

Before sending `https://messkhata.in/join/<slug>` to your first real mess owner or college student group:

| Step | Task | Location | Notes |
|---|---|---|---|
| 1 | **Set `CRON_SECRET` in Production** | Vercel / Cloudflare Project Settings | Generate a secure 32-character random string and set `CRON_SECRET=<secret>`. Add header `Authorization: Bearer <secret>` to your scheduled nightly cron job (`00:05 IST`). |
| 2 | **Set `NEXT_PUBLIC_ENABLE_DEMO_PERSONAS=false`** | Production Environment Variables | Ensures all demo shortcut buttons ("Instant Testing Personas") remain hidden in production. |
| 3 | **Custom SMTP Email Configuration** | Supabase Dashboard > Authentication > SMTP Settings | Supabase default built-in email service rate limits to 3 emails/hour. Hook up a transactional SMTP provider (Resend, Brevo, AWS SES, or SendGrid) so student OTP emails arrive instantly without rate-limit errors. |
| 4 | **Verify Support Email Routing** | Domain DNS / Google Workspace / Zoho Mail | Verify that `support@messkhata.in` forwards to your active personal/team inbox to receive user inquiries and grievance notices. |
