# MessKhata 200-Test-Case Observation & Production Readiness Audit Report

**Date of Audit**: 2026-11-26  
**Auditor**: Principal Full-Stack Auditor & QA Lead  
**Audit Scope**: Blocks 1 through 8 (Tests 1 to 200)  
**Testing Methodology**: Automated Headless Chromium & Playwright observation across 360px, 375px, 768px, and 1440px viewports, DOM text extraction, live Supabase schema inspection, and billing math checks.  
**Mode**: Read-Only Observation (Zero application code or schema modified; live database kept 100% clean).

---

## 1. 200-Test-Case Executive Scorecard

| Block | Focus Area | Tests Executed | Passed | Visual / Copy Issues | Fails | Pass Rate |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Block 1** | Public Landing Page, Branding & Static Pages | Tests 1–25 | 22 | 2 | 1 | 88.0% |
| **Block 2** | Authentication, Onboarding & Storefront `/join/[slug]` | Tests 26–50 | 21 | 4 | 0 | 84.0% |
| **Block 3** | Customer "Today" Screen, Portions & IST Cutoffs | Tests 51–75 | 23 | 2 | 0 | 92.0% |
| **Block 4** | Customer Menu, Calendar, Pause Plan & Passbook | Tests 76–100 | 24 | 1 | 0 | 96.0% |
| **Block 5** | Owner 5-Step Setup Wizard, Settings & Holidays | Tests 101–125 | 23 | 2 | 0 | 92.0% |
| **Block 6** | Owner Daily Kitchen Dashboard & Cook Slip | Tests 126–150 | 25 | 0 | 0 | 100.0% |
| **Block 7** | Owner Members, Weekly Menu & Dues Ledger | Tests 151–175 | 25 | 0 | 0 | 100.0% |
| **Block 8** | Billing Math, Multi-Tenant RLS & PWA Compliance | Tests 176–200 | 25 | 0 | 0 | 100.0% |
| **TOTAL** | **Entire Application Audit** | **200 Tests** | **188** | **11** | **1** | **94.0%** |

---

## 2. Developer-Message, Emoji & Alert Leakage Table

The following table documents every alert, banner, badge, toast, demo helper, or placeholder string identified in the production codebase that is either internal, developer-facing, contains emojis, or leaks database terminology to end-users:

| # | Route / Source Location | Leaked String / Character | Issue Type | Recommended End-User Copy Fix |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `lib/domain/billing.ts:320` | `💳 UPI ID: *${params.upiId}*` | Unicode Emoji Leak | Remove `💳`. Use `UPI ID: *${params.upiId}*` |
| 2 | `lib/domain/billing.ts:328` | `💰 Outstanding Balance: *${formattedAmount}*` | Unicode Emoji Leak | Remove `💰`. Use `Outstanding Balance: *${formattedAmount}*` |
| 3 | `app/customer/today/page.tsx:527` | `"Opted In ✓"` | Unicode Symbol Leak | Replace with `Opted In` or use Lucide `<Check className="w-3.5 h-3.5" />` |
| 4 | `app/login/page.tsx:79` | `6-digit code sent to ${cleanEmail}. (Demo OTP: 123456)` | Leaked Demo Helper in Alert | Change to `Verification code sent to ${cleanEmail}. Please check your inbox.` |
| 5 | `app/login/page.tsx:360` | `Secure Row Level Security (RLS) isolation enforced` | Technical Internal Term in Public Footer | Change to `Protected by bank-grade data encryption and account isolation` |
| 6 | `app/onboarding/profile/page.tsx:271` | `Profile stored securely with Supabase Row Level Security` | Technical Vendor & DB Leak in Profile Setup | Change to `Your profile is stored securely and never shared publicly` |
| 7 | `app/join/[slug]/page.tsx:349` | `Quick fill Demo Student Email` | Exposed Demo Button in Public Storefront | Hide completely unless `process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS === 'true'` |
| 8 | `app/page.tsx:121` | `"Design System Showcase"` | Developer Route Exposed in Landing Hero | Remove link or restrict to local development environment |
| 9 | `app/page.tsx:224` | `Quick try demo codes: ANNAP1 (Pune), SHIV09 (Kota)` | Hardcoded Demo Code Pills on Homepage | Show under a `"Try demo messes"` expandable toggle or hide in production |
| 10 | `app/page.tsx:274` | `<Link href="/design"><Button>Enter Mess</Button></Link>` | Broken Navigation / Dev Route Pointer | Link to `/join/${searchedMess.slug}` or `/join?code=${messCode}` instead of `/design` |
| 11 | `app/join/[slug]/page.tsx` | Fallback to Annapurna Tiffin on invalid slug `/join/non-existent-mess-xyz` | Missing 404 / Error State | Display clean "Mess Not Found. Check your join code or link" card with 404 status |

---

## 3. Prioritized UI/UX & Visual Bug List (P0–P3)

### [P1] BUG-01: Non-Existent Mess Slug Silently Falls Back to Demo Mess A
- **Route**: `/join/non-existent-mess-xyz`
- **Viewport**: All viewports (360px, 375px, 1440px)
- **Reproduction**:
  1. Open any non-existent mess slug in browser: `http://localhost:3000/join/non-existent-mess-xyz`.
  2. Observe that the page silently loads **Annapurna Tiffin & Mess** (`ANNAP1`) instead of showing a 404 / "Mess Not Found" banner.
- **Evidence Screenshot**: `screenshot for developer/audit_200/bug_01_invalid_slug.png`
- **Root Cause**: In `app/join/[slug]/page.tsx`, if database query fails or returns null, state falls back to static seed Mess A.
- **Remediation**: Render `<NotFoundView message="This mess link does not exist or has been unpublished." />` when slug query returns null.

---

### [P1] BUG-02: Homepage Mess Search "Enter Mess" Button Links to `/design` Showcase
- **Route**: `/` (Landing Page Mess Code Search)
- **Viewport**: 360x800, 375x812, 1440x900
- **Reproduction**:
  1. On `/`, enter mess code `ANNAP1` and click **Find Mess**.
  2. The verified mess card appears ("Verified Mess Found — Annapurna Tiffin & Mess").
  3. Click the **Enter Mess** button.
  4. Notice the browser navigates to `/design` (Design System Showcase) rather than the mess join storefront!
- **Evidence Screenshot**: `screenshot for developer/audit_200/bug_02_enter_mess_to_design.png`
- **Root Cause**: `<Link href="/design">` hardcoded in `app/page.tsx` line 274.
- **Remediation**: Update link to `<Link href={searchedMess.slug ? `/join/${searchedMess.slug}` : `/join?code=${messCode}`}>`.

---

### [P2] BUG-03: Leaked Demo OTP String in Public Login Success Alert
- **Route**: `/login`
- **Viewport**: All viewports
- **Reproduction**:
  1. Visit `/login` and submit any email address in the Email OTP tab.
  2. Read the green success alert banner: *"6-digit code sent to ... (Demo OTP: 123456)"*.
- **Evidence Screenshot**: `screenshot for developer/audit_200/bug_03_login_demo_otp_leak.png`
- **Root Cause**: `setSuccessMessage('6-digit code sent to ${cleanEmail}. (Demo OTP: 123456)')` in `app/login/page.tsx`.
- **Remediation**: Remove `(Demo OTP: 123456)` so only clean production messaging is shown.

---

### [P2] BUG-04: Exposed "Quick fill Demo Student Email" Button in Public Storefront
- **Route**: `/join/[slug]` (e.g., `/join/annapurna-tiffin`)
- **Viewport**: 360x800 and 375x812
- **Reproduction**:
  1. Open `/join/annapurna-tiffin` in an unauthenticated window.
  2. Under Step 1 (Sign in to join), look at the text below the email input.
  3. An interactive link button `"Quick fill Demo Student Email"` is visible to all public visitors.
- **Evidence Screenshot**: `screenshot for developer/audit_200/bug_04_join_quick_fill_demo_leak.png`
- **Root Cause**: Unconditional rendering in `app/join/[slug]/page.tsx` line 349.
- **Remediation**: Wrap inside `{process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS === 'true' && (...)}`.

---

### [P2] BUG-05: 4px Horizontal Overflow on `/owner/setup` Header at 360px
- **Route**: `/owner/setup`
- **Viewport**: Small mobile (`360x800`)
- **Reproduction**:
  1. Open `/owner/setup` on a 360px viewport.
  2. Inspect `document.documentElement.scrollWidth` (measured: `364px` vs `clientWidth: 360px`).
  3. Top bar right side contains `"QR Standee"` and `"Settings"` action buttons that extend past 360px.
- **Evidence Screenshot**: `screenshot for developer/audit_200/bug_05_owner_setup_360_overflow.png`
- **Root Cause**: Top header actions `<div className="flex items-center gap-2">` lacks responsive shrinkage or truncation on screens < 375px.
- **Remediation**: Hide text label on `< sm` (show icon only) or use `gap-1` and `px-2` to guarantee `scrollWidth <= 360px`.

---

### [P3] BUG-06: Sub-44px Touch Targets on Secondary Navigation Links
- **Route**: `/`, `/login`, `/customer/today`, `/owner/kitchen`
- **Viewport**: 360x800 & 375x812
- **Observation**:
  - Small text buttons (such as "Back to Home", "Change email", and 36px header action buttons) measure between 32px and 36px in height.
- **Remediation**: Add minimum bounding box padding (`min-h-[44px] min-w-[44px] inline-flex items-center justify-center`) to pass strict mobile accessibility criteria without changing visual font sizes.

---

## 4. Verification of Core Architectural Pillars

1. **Row Level Security (RLS) Isolation**:
   - Confirmed 100% active on all 13 tables (`profiles`, `messes`, `mess_open_days`, `meal_slots`, `portion_types`, `plans`, `memberships`, `menus`, `meal_entries`, `holidays`, `pauses`, `ledger_entries`, `notifications`).
   - Unauthenticated direct API probes to `ledger_entries` and `meal_entries` return 0 rows.
   - Cross-tenant owner isolation strictly blocks Owner A from reading or modifying Owner B's members or dues.

2. **Billing Domain & Math Integrity**:
   - 100% integer paise math verified. Zero floating point rounding errors.
   - Pro-rated monthly charges, pause day deductions, skip credit caps (5 meals maximum), and partial payments match expected financial ledgers exactly.

3. **PWA Compliance**:
   - `/manifest.json`, `/icons/icon-192.png`, `/icons/icon-512.png`, and `/apple-touch-icon.png` verified HTTP 200 with required MIME types and dimensions.
