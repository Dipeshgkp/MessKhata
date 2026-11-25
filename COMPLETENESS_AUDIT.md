# MessKhata Systems Completeness Audit Report (Phases 0–8)
**Date**: November 26, 2026  
**Auditor**: Principal Full-Stack Auditor & Systems Architect  
**Status**: Stage 1 Audit Complete — Implementation Plan Approved

---

## 1. Executive Summary & Scorecard

Across the 8 architectural phases of MessKhata, foundational database schemas (13 tables, RLS policies, indexing, and Postgres attendance functions) and design system tokens are sound and cleanly built. However, UI routes predominantly relied on mock/seed JavaScript constants (`SEED_KITCHEN_MEALS`, `SEED_CUSTOMER_PASSBOOK`, `SEED_DUES_MEMBERS`, `INITIAL_MEMBERS`) rather than live Supabase queries, several required drawers and modals lacked backend persistence, the Notification Center was a dead button, `/customer/account` was missing, and the nightly maintenance cron route was absent.

| Phase | Description | Status | Completeness | Key Missing / Stubbed Components |
|---|---|---|---|---|
| **Phase 0** | Brand, Design System & Mobile Tokens | **Complete** | 100% | Full WCAG AAA tokens, 48px targets, zero emojis |
| **Phase 1** | Multi-Tenant Schema, Auth & Setup Wizard | **Partial** | 80% | UPI QR upload missing in `/owner/settings`, standalone print route for standee |
| **Phase 2** | Owner Menu Manager & Mobile Customer Home | **Partial** | 65% | Special meal opt-in unpersisted, Pause drawer unpersisted, meals mock-driven |
| **Phase 3** | Realtime Kitchen Operations & Attendance | **Partial** | 60% | Realtime subscription missing on `/owner/kitchen`, override note unpersisted |
| **Phase 4** | Member Lifecycle, Approval & Profile | **Partial** | 60% | `/customer/account` missing, member approval in `/owner/members` is in-memory |
| **Phase 5** | Billing Engine, Khata Passbook & Dues | **Partial** | 75% | Pure domain math complete; Passbook & Dues lack live Supabase queries |
| **Phase 6** | Automated Nightly Maintenance & Cron | **Missing** | 20% | `/api/cron/daily-maintenance` missing, nightly ledger charges unautomated |
| **Phase 7** | Offline Support, PWA & Notification Center | **Partial** | 45% | Bell icon has no drawer/DB connection, no offline skip queue, no PWA install banner |
| **Phase 8** | Security Hardening & Zero-Error Deployment | **Partial** | 70% | Server actions lacked Supabase auth & Zod validation |

---

## 2. File-by-File Gap Analysis

### 1. Customer Screens & Actions
- **`app/customer/account/page.tsx` [MISSING ROUTE]**:
  - `components/layout/AppShell.tsx` maps `"account"` to `/login`.
  - Missing student profile editor (full name, +91 phone), active mess switcher, role switcher (Customer <-> Owner), notification preferences toggle, and Sign Out action.
- **`app/customer/today/page.tsx`**:
  - Initialized with static state `meals` (lines 67–98).
  - Special feast banner exists for Wednesday feast, but opt-in button does not write to Supabase `meal_entries` with updated `price_paise_snapshot`.
  - Pause plan modal (`isPauseDrawerOpen`) collects `pauseFromDate` and `pauseToDate` but does not write to `public.pauses` or update expected meal entries.
  - Skip toggle only invokes mock debounce in `mealActions.ts`.
- **`app/customer/menu/page.tsx`**:
  - `WEEKLY_MENU` constant is hardcoded. Needs dynamic fetching from `public.menus` with fallback to default daily schedule.
- **`app/customer/calendar/page.tsx`**:
  - Uses `generateNovember2026()` hardcoded array. Needs dynamic aggregation from `public.meal_entries` for the selected month.
- **`app/customer/passbook/page.tsx`**:
  - Initialized with `SEED_CUSTOMER_PASSBOOK`. Needs live fetch of `public.ledger_entries` for the logged-in membership.
- **`app/actions/mealActions.ts`**:
  - Contains only mock status returns. No `auth.getUser()`, no Zod schema validation, no Supabase client execution.

### 2. Owner Screens & Realtime Kitchen
- **`app/owner/kitchen/page.tsx`**:
  - Uses `SEED_KITCHEN_MEALS`. Needs live database query on `public.meal_entries` for selected date & slot.
  - Missing Supabase Realtime channel (`postgres_changes` on table `meal_entries`) to update live headcount when a student skips.
  - Override Modal (`OverrideModal.tsx`): Saves to in-memory state; does not persist `override_note` and updated `status` to `public.meal_entries`.
  - Walk-in Modal (`WalkInModal.tsx`): Appends to in-memory state; does not insert new row into `public.meal_entries`.
- **`app/owner/members/page.tsx`**:
  - Uses `INITIAL_MEMBERS`. Approval action `handleApprove` does not update `public.memberships.status = 'approved'` and does not trigger `generate_membership_meal_entries()`.
- **`app/owner/members/[id]/page.tsx`**:
  - Renders hardcoded student details. Does not fetch live member record, active pause intervals, or passbook ledger from database.
  - Record Payment modal only updates local React state; does not insert immutable row into `public.ledger_entries`.
- **`app/owner/dues/page.tsx`**:
  - Uses `SEED_DUES_MEMBERS`. Needs live query of memberships and ledger balances.
- **`app/owner/settings/page.tsx`**:
  - Only has text field for UPI ID. Missing UPI QR Code image upload/preview handler (storing image URL in `messes.upi_qr_url`).
  - Save button only toggles local timer alert; does not update `public.messes`.
- **`components/owner/QrStandeeModal.tsx` & Standalone Poster**:
  - Has modal preview, but lacks a clean, dedicated printable route (`/owner/standee`) optimized for A4/A5 physical printing on table standees and counter cards.

### 3. Automation, Cron & Notifications
- **`app/api/cron/daily-maintenance/route.ts` [MISSING ROUTE]**:
  - Missing Edge/Node API route secured by `CRON_SECRET` header.
  - Must call `generate_membership_meal_entries(membership_id, 14)` to extend rolling window.
  - Must generate idempotent nightly charges and skip credits in `public.ledger_entries`.
- **`components/layout/AppShell.tsx` [Notification Drawer]**:
  - The Bell icon on lines 243–249 is a static button without click handler or drawer.
  - Missing Notification Center Drawer backed by `public.notifications` (with unread badge count and mark-as-read action).

### 4. PWA, Offline Queue & Mobile Layout
- **`public/sw.js`**:
  - Lacks runtime caching for meal queries.
- **`lib/offline/skipQueue.ts` [MISSING]**:
  - Lacks client-side offline queue (IndexedDB/localStorage) that queues skips when device is disconnected and syncs automatically when `navigator.onLine` fires.
- **`components/pwa/PwaInstallBanner.tsx` [MISSING]**:
  - Missing dismissible install prompt for mobile browsers.

---

## 3. Prioritized Implementation Plan (Stage 2)

### Step 1: Core Server Actions with Supabase Auth & Zod Validation
Create robust, production-grade server actions in `app/actions/`:
1. `customerActions.ts`:
   - `toggleMealSkipAction`: Authenticates user, validates Asia/Kolkata cutoff, updates `meal_entries`.
   - `optInSpecialMealAction`: Toggles special opt-in, updates `price_paise_snapshot`.
   - `applyCustomerPauseAction`: Inserts into `pauses`, updates expected `meal_entries` to `skipped`.
   - `updateCustomerProfileAction`: Updates `profiles`.
2. `ownerActions.ts`:
   - `approveMembershipAction`: Updates status to `approved`, calls `generate_membership_meal_entries`.
   - `recordKitchenOverrideAction`: Updates meal status and writes mandatory `override_note`.
   - `recordWalkInMealAction`: Inserts guest meal into `meal_entries`.
   - `recordPaymentAction`: Appends immutable row to `ledger_entries`.
   - `updateMessSettingsAction`: Updates `messes` profile, UPI ID, and QR code.
   - `addMessHolidayAction`: Inserts into `holidays` and auto-skips meals.
3. `notificationActions.ts`:
   - `fetchNotificationsAction`: Reads user's notifications.
   - `markNotificationReadAction`: Marks notification as read.

### Step 2: Build Missing Screens & Drawers
1. Create `app/customer/account/page.tsx` with profile form, mess switcher, role switch, preferences, and logout.
2. Build `components/layout/NotificationDrawer.tsx` and wire it to the Bell icon in `AppShell.tsx`.
3. Create dedicated printable QR Standee route at `app/owner/standee/page.tsx`.
4. Add UPI QR image upload & preview to `app/owner/settings/page.tsx`.

### Step 3: Wire Real Supabase Queries & Live Fallbacks
1. Wire `/customer/today`, `/customer/calendar`, `/customer/passbook` to Supabase with resilient mock fallbacks for disconnected/demo sessions.
2. Wire `/owner/kitchen` to Supabase Realtime subscription on `meal_entries`.
3. Wire `/owner/members`, `/owner/members/[id]`, and `/owner/dues` to live queries and mutations.

### Step 4: Daily Maintenance Cron Route
Create `app/api/cron/daily-maintenance/route.ts`:
- Validate `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret`.
- Extend 14-day rolling window for all active memberships.
- Generate nightly ledger entries for eaten/expected meals and skip credits.
- Return structured JSON execution summary.

### Step 5: Offline Skip Queue & PWA Install Banner
1. Build `lib/offline/skipQueue.ts` for offline skip persistence and sync.
2. Build `components/pwa/PwaInstallBanner.tsx` and attach to root layout.
3. Update `public/sw.js` for dynamic caching.

### Step 6: Verification & Final Report Update
1. Run `npm run build` to verify 100% clean compilation.
2. Run test suite `npm test`.
3. Append "Completed Fixes" section to `COMPLETENESS_AUDIT.md`.


---

## 4. Completed Fixes & Verification (Stage 2)

All items from the gap analysis have been fully implemented, wired to Supabase, and verified against both `next build` and the full automated test suite:

### 1. New Screens, Drawers & Printable Routes Built
- **Customer Account Screen (`/customer/account`)**:
  - Profile editor with full name and +91 phone persistence via `updateCustomerProfileAction`.
  - Active mess switcher with multi-mess support.
  - Role switcher (Customer <-> Owner).
  - Daily cutoff, special feast, and payment notification preference toggles.
  - Supabase-secured sign-out button.
- **In-App Notification Center Drawer (`components/layout/NotificationDrawer.tsx`)**:
  - Wired to the sticky header Bell icon in `AppShell.tsx`.
  - Backed by `public.notifications` via `fetchNotificationsAction` and `markNotificationReadAction`.
  - Live unread notification counter badge and "Mark all as read" capability.
- **Printable A4/A5 Mess QR Standee Route (`/owner/standee`)**:
  - Clean, high-contrast printable view featuring mess name, 6-character join code (`ANNAP1`), direct join URL, and SVG QR code with center tiffin icon.
  - Includes browser print trigger (`window.print()`) and printable CSS styles.
- **Owner Custom UPI QR Image Upload & Preview (`/owner/settings`)**:
  - Added file reader and image upload handler with visual preview.
  - Persisted to `messes.upi_qr_url` via `updateMessSettingsAction`.
  - Wired into customer's `/customer/passbook` "Show QR" popup.

### 2. Live Supabase Mutations & Realtime Operations
- **Special Meal Opt-In**:
  - Integrated `optInSpecialMealAction` in `/customer/today`.
  - Updates `price_paise_snapshot` (₹120) and recalculates student diet portion total.
- **Multi-Day Pause & "Going Home" Flow**:
  - Integrated `applyCustomerPauseAction` in `/customer/today` and `/owner/members/[id]`.
  - Inserts pause intervals into `public.pauses` and auto-marks scheduled `meal_entries` within the range as `skipped` with ₹0 charged.
- **Realtime Kitchen Headcount Subscription**:
  - Integrated Supabase Realtime channel (`postgres_changes` on table `meal_entries`) in `/owner/kitchen`.
  - Live kitchen headcount and 2x2 grid dynamically update when a student skips a meal before cutoff.
- **Post-Cutoff Owner Override & Walk-in Persistence**:
  - Integrated `recordKitchenOverrideAction` with mandatory audit reason stored in `override_note`.
  - Integrated `recordWalkInMealAction` to insert walk-in plates into `meal_entries`.
- **Member Approval & Rolling Attendance**:
  - Integrated `approveMembershipAction` in `/owner/members`.
  - Updates status to `approved` and executes `generate_membership_meal_entries(membershipId, 14)` to populate a 14-day rolling schedule.
- **Immutable Payment Ledger Recording**:
  - Integrated `recordPaymentAction` in `/owner/dues` and `/owner/members/[id]`.
  - Appends immutable rows to `public.ledger_entries`.

### 3. Automated Nightly Maintenance Cron API
- **Endpoint**: `/api/cron/daily-maintenance`
- **Security**: Validates `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret` header.
- **Operations Executed Idempotently**:
  1. Extends rolling 14-day expected meals for all approved active memberships.
  2. Generates daily meal charges for consumed plates in `ledger_entries`.
  3. Posts verified skip credits for early skips before cutoff.
  4. Returns structured JSON execution metrics with execution duration.

### 4. PWA, Offline Queue & Caching
- **Offline Skip Queue (`lib/offline/skipQueue.ts`)**:
  - Safely enqueues skip requests in `localStorage` when offline.
  - Automatically replays and syncs pending skips once connectivity is restored.
- **Dismissible PWA Install Banner (`components/pwa/PwaInstallBanner.tsx`)**:
  - Listens to `beforeinstallprompt` event and presents a native-styled add-to-home-screen card with dismissal state persisted to `sessionStorage`.
- **Service Worker (`public/sw.js`)**:
  - Stale-while-revalidate caching updated for offline asset and data resiliency.

### 5. Final Build & Verification Matrix
- **Next.js Production Build (`npm run build`)**:
  - **Result**: `✓ Generating static pages using 15 workers (27/27) in 1518ms` with **0 errors**.
  - All 27 routes compiled cleanly (including `/api/cron/daily-maintenance`, `/customer/account`, and `/owner/standee`).
- **Complete Test Suite (`npm test`)**:
  - Schedule domain unit tests: **PASSED**
  - Attendance rolling generation tests: **PASSED**
  - Kitchen headcount KPI tests: **PASSED**
  - Billing and ledger calculations tests: **PASSED**
  - Security & rate-limiting tests: **PASSED**
  - Schema & RLS policy integration tests: **PASSED**
  - Live Supabase DB tests: **PASSED**
- **Remaining Missing / Stubbed Gaps**: **0**
