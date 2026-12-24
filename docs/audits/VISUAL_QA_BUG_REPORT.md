# MessKhata Visual QA & UX Audit Report

**Audit Date:** November 26, 2026  
**Auditor:** Principal UX & QA Visual Auditor (Antigravity Side-Panel Browser Subagent)  
**Target Environments:** `http://localhost:3000` (Local Dev) & Live Supabase PostgreSQL DB (`yretalzkpifbptnibopj`)  
**Tested Viewports:** Mobile Portrait (`360×800`) & Desktop HD (`1280×800`)  
**Screenshots Archive:** `screenshot for developer/visual_qa/` (88 captured screenshots)

---

## Executive Summary

A comprehensive visual, responsive, and functional audit was conducted across 100% of MessKhata's public, customer, and owner routes. While the core UI design follows modern tailwind standards and typography, critical functional blockers and severe UX disconnects were discovered:
1. **Core mutations do not persist on page reload (F5):** Outside of `/owner/holidays`, virtually every button action across `/customer/today`, `/owner/kitchen`, `/owner/members`, `/owner/dues`, and `/owner/settings` behaves only as an in-memory optimistic update or fails to bind to live Supabase rows.
2. **Supabase date arithmetic query bug (HTTP 400):** Supabase queries generated on November 26 send an invalid date string `2026-11-31` (November has only 30 days), breaking data fetching.
3. **Cross-route data contradictions:** Rahul Sharma's passbook, member details, dues, and kitchen status show completely conflicting figures (e.g. ₹1,460 Due vs. ₹2,000 Advance).
4. **Missing navigation on 3 owner routes:** `/owner/members`, `/owner/menu`, and `/owner/dues` lack sidebar and bottom navigation, trapping the user.
5. **Mobile layout bugs at 360px:** Horizontal scrollbar appears on the landing page, buttons wrap awkwardly in `/owner/settings` and `/customer/today` vacation drawer, and native browser dropdown chevrons collide with custom SVGs.

---

## Section A: Critical Functional Bugs (P0)

### A.1 Demo Login Returns HTTP 403 & Diverts to Profile Onboarding (`/login`)
- **Route & Component:** `/login` -> "Instant Testing Personas (Demo)" -> `Student A (Rahul Sharma)` -> `Verify & Continue`
- **Viewport:** Mobile (`360×800`) & Desktop (`1280×800`)
- **Behavior:** Clicking the Rahul Sharma demo card sends a `POST .../auth/v1/verify` request that fails with HTTP `403`. Instead of redirecting to the student dashboard (`/customer/today`), the user is redirected to `/onboarding/profile`.
- **Evidence:** `screenshot for developer/visual_qa/step_20.png`, `step_22.png`
- **Impact:** Anyone trying demo personas or unauthenticated testing cannot access the student portal cleanly.

### A.2 Core Student & Owner State Mutations Reset on Page Refresh (F5)
Every interactive toggle and button across the customer and owner dashboards reverts to mock/initial seed data immediately upon pressing F5:
- **A.2.1 `/customer/today` Skip Meal & Special Thali:** Toggling "Skip Tonight's Dinner" -> "Yes, Skip Meal" updates the badge optimistically to `Skipped`, but pressing F5 reverts it back to `Expected (Confirmed)`. Special Feast opt-in and custom thali selection also revert to default `Half Diet (₹60)`.
  - *Evidence:* `step_26_shot_2_customer_today_skipped_mobile.png`, `step_31_shot_1_customer_today_confirmed_skip.png`
- **A.2.2 `/owner/kitchen` Headcount Taps:** Tapping `Mark Eaten`, using `Post-Cutoff Owner Override (No-Show)`, adding `+ Walk-in Guest`, or clicking `Mark All Remaining Expected as Eaten` all update the KPI numbers optimistically. Upon F5 reload, all entries revert to initial hardcoded seed values.
  - *Evidence:* `step_48.png`, `step_52.png`
- **A.2.3 `/owner/members` Approval Workflow:** Clicking `Approve` on pending member `Amit Verma` marks him approved in local state, but F5 reload immediately reverts him back to `PENDING`.
  - *Evidence:* `step_52_shot_1_owner_members_mobile.png`
- **A.2.4 `/owner/menu` Custom Thali Toggles & Publish:** Toggling `Paneer Special Thali` or clicking `Publish Menu` reverts to unchecked upon F5 reload.
  - *Evidence:* `step_60_shot_1_owner_menu_mobile.png`
- **A.2.5 `/owner/dues` Record Payment:** Recording a ₹100 cash payment for Sneha Patel reduces her dues from `₹840` to `₹740` optimistically, but F5 reload restores `₹840 Due`.
  - *Evidence:* `step_66_shot_1_owner_dues_record_payment_modal.png`
- **A.2.6 `/owner/settings` Profile Save:** Updating contact phone number and clicking `Save Changes` displays a success toast, but F5 reload reverts back to `+91 98220 12345`.
  - *Note:* Only `/owner/holidays` CRUD operations persisted to live Supabase across page reloads.

### A.3 Supabase Query Fails with HTTP 400 Due to Invalid Date `2026-11-31`
- **Routes & Action:** `/customer/today`, `/owner/members/mem-amit`
- **Bug:** Query string construction for Supabase `menus`, `portion_types`, and `meal_entries` calculates an impossible date: `2026-11-31` (November has only 30 days). Supabase rejects the query with HTTP `400 Bad Request`.
- **Additional Defect:** Loading `/owner/members/:id` (e.g. `/owner/members/mem-amit`) always renders hardcoded Rahul Sharma mock data regardless of the ID in the URL.

### A.4 Severe Cross-Route Data Contradictions & Hardcoded Mocks
- **Passbook vs. Member Profile vs. Owner Dues:**
  - `/customer/passbook` shows Rahul Sharma with **`₹1,460 Current Outstanding Due`**.
  - `/owner/members/mem-amit` (hardcoded to Rahul) shows **`₹2,000 Advance Available`**.
  - `/owner/dues` shows Rahul Sharma as **`₹0 Settled`** with a different room number and meal plan.
- **Kitchen vs. Student Today:**
  - `/owner/kitchen` shows Rahul Sharma ordered `Chicken Thali +Special Feast (₹120)`.
  - `/customer/today` shows Rahul Sharma selected `Half Diet (₹60)`.
- **Calendar vs. Student Today:**
  - `/customer/calendar` shows `38 Plates`, a nonsensical **`-4 Skips`** (negative skip count!), and marks Today Dinner as `EATEN`.
  - `/customer/today` shows `19 Plates`, `6 Skips`, and Today Dinner as `Expected (Confirmed)`.
- **Weekday Calculation Error on Customer Menu:**
  - `/customer/menu` labels `Today (26 Nov)` as `Wednesday` instead of `Thursday`.

### A.5 Non-Scannable Decorative QR Standee & Broken Settings QR
- **Routes:** `/owner/standee`, `/owner/settings`
- **Bug on Standee:** The QR standee renders a decorative SVG composed of a static 7×7 grid that cannot be parsed by phone cameras or Google Lens. It does not encode the actual UPI VPA or join URL.
  - *Evidence:* `step_79_shot_1_standee_mobile.png`
- **Bug in Settings:** `/owner/settings` renders the MessKhata tiffin-carrier icon inside `<img alt="Mess UPI QR Code">` instead of an uploaded UPI QR code.

### A.6 Broken Links & Unvalidated Modal Submission
- **`/owner/dues` -> `View Passbook` button:** Clicking does nothing (no route change, no dialog, completely dead control).
- **`/` -> `Register Your Mess` modal:** Clicking `Create Mess & Generate Code` with all 4 input fields empty navigates straight to `/owner/setup` with zero validation.
- **`/customer/today` -> `View Passbook >` card:** Links incorrectly to `/customer/calendar` instead of `/customer/passbook`.
- **Modal Keyboard Trap:** The `Record Payment` modal on `/owner/members/mem-amit` does not close when pressing the `Escape` key.

---

## Section B: UX Conflicts, Redundancies & Flow Friction (P1)

### B.1 Missing Navigation Bars on 3 Owner Routes
- **Routes:** `/owner/members`, `/owner/menu`, `/owner/dues`
- **Defect:** While `/owner/kitchen` features the full left sidebar (desktop) and bottom navigation bar (mobile), `/owner/members`, `/owner/menu`, and `/owner/dues` render without any navigation chrome. Once a user navigates there, they are completely trapped and must use browser back or manually type URLs to return to the Kitchen or Settings.
- *Evidence:* `step_52_shot_2_owner_members_desktop.png`, `step_60_shot_2_owner_menu_desktop.png`

### B.2 Notification Bell Missing on Desktop (`/customer/today`)
- The notification bell icon renders in the top bar on mobile (`360×800`), but disappears completely on desktop (`1280×800`) headers and sidebars.

### B.3 Duplicate & Conflicting CTAs
- **`/` (Landing Page):**
  - Displays 2 redundant Design System links in the top navbar (`Design System Showcase` and `UI System`), plus a 3rd link in the body (`Developer: Open /design Showcase`).
  - Footer `Register Mess` button links to `/owner/setup`, while header `Register Mess` links to `/login?role=owner`.
- **`/owner/setup` (Step 1):** Three simultaneous triggers for the QR Standee on the same screen (`Print QR` in header, `Print QR Standee` in sidebar, and `View QR Standee` in page body).
- **`/owner/holidays`:** Two identical primary buttons labeled `+ Declare Holiday` (header) and `+ Add Holiday` (body) sit directly above each other.
- **`/owner/menu`:** Has both a `Mark as Special Feast Meal` toggle and a `Custom Meal & Special Thalis` section offering the same `₹120 Chicken Thali`. Additionally, the **Morning (Breakfast)** slot is entirely missing from `/owner/menu` despite existing on `/owner/kitchen`.

### B.4 Contradictory Cutoff States on Kitchen Dashboard (`/owner/kitchen`)
- The page header claims `Cutoff: 7:30 PM IST`, while Sneha Patel's individual student row specifies `5:30 PM cutoff`.
- The Dinner tab banner reads `Cutoff in 7h 5m • Live Headcount` (indicating before cutoff), but clicking `Cook Slip` or `Owner Override` opens modals claiming `Cutoff time has passed / LOCKED`.
- The Morning (Breakfast) and Yesterday tabs both erroneously display the Dinner cutoff banner (`Cutoff in 7h 5m • Live Headcount`).
- `/owner/members` lists `Amit Verma` as `PENDING` approval, yet he is already included in the active Dinner expected count on `/owner/kitchen`.

### B.5 Demo & Form UX Friction
- **Interactive Preview Card on Landing (`/`):** When dinner is skipped in the interactive card, the Diet buttons disable properly, but the `Extra Sweet Bowl` add-on checkbox remains enabled.
- **Demo Quick-Pills on Landing (`/`):** Clicking the `SHIV09` demo pill initially displays `Annapurna Tiffin (Pune)` until the asynchronous fetch completes.
- **Bare `/join` Route:** Visiting `/join` directly defaults silently to `Annapurna Tiffin & Mess` (identical to `/join/annapurna-tiffin`) instead of prompting the user to enter their mess code.
- **Native Browser Popups for Deletion:** Account and Mess deletion on `/customer/account` and `/owner/settings` trigger unstyled native `window.confirm()` dialogs rather than polished branded modals.
- **Accessibility Violations (Nested Interactive Elements):** Invalid HTML with `<button>` elements nested inside `<a>` tags found on `/customer/account`, `/owner/setup`, `/owner/kitchen`, `/owner/members`, and `/owner/settings`. Icon-only links on `/owner/setup` and `/owner/holidays` lack `aria-label` attributes.

---

## Section C: Mobile & Desktop Visual / Layout Flaws (P2)

### C.1 Mobile Horizontal Overflow on Landing Page (`360×800`)
- **Route:** `/`
- **Bug:** A horizontal scrollbar appears on 360px mobile viewports because the Quick-Join card and interactive preview stretch the viewport width to ~763px.
- **Evidence:** `screenshot for developer/visual_qa/step_4_shot_1_landing_mobile.png`, `step_6.png`

### C.2 Header Crowding, Button Wrapping & Text Truncation (`360×800`)
- **`/owner/settings`:**
  - The `MessKhata` logo touches the `Holidays` button with `0px` margin.
  - `QR Standee` button wraps onto 2 lines.
  - `Launch Setup Wizard` and `Save Changes` buttons wrap text onto 2 lines.
  - `Published & Active` badge wraps onto 2 lines.
  - `Full Address` input value truncates at `"Univers"`.
  - Mess join link (`https://messkhata.in/join/annapurna-tiffin`) wraps awkwardly mid-word.
  - *Evidence:* `step_75_shot_1_settings_mobile.png`
- **`/customer/today`:** The `Student` badge visually overlaps the `Code: ANNAP1` tag, and the mess name truncates to `"Anna..."`.
- **`/owner/standee`:** The join URL `http://localhost:3000/join/annapurna-tiffin` breaks mid-word (`annapurna-\ntiffin`).
  - *Evidence:* `step_79_shot_1_standee_mobile.png`
- **`/` (Landing Page):**
  - Quick-Join input placeholder truncates to `"Enter Mess Code (e.g. ANN"`.
  - `"Register Your Mess (Free for 14 Days)"` button wraps onto 2 lines inside a fixed 48px height button, causing vertical overflow.
  - `"Enter Mess"` button text wraps onto 2 lines.

### C.3 Vacation Drawer Text Clipping (`/customer/today`, `360×800`)
- Opening the "Going Home / Pause Plan" drawer on a 360px screen causes the primary button `"Confirm Vacation Pause"` to wrap onto 3 lines, clipping both the top and bottom text against its container padding.
- *Evidence:* `step_26_shot_3_customer_today_pause_mobile.png`

### C.4 Overlapping Double Chevrons on `<select>` Dropdowns
- Missing Tailwind `appearance-none` on standard `<select>` elements causes native operating system dropdown arrows to render directly beneath custom SVG chevrons:
  - Landing page Special Thali select
  - Design showcase select primitive (`/design`)
  - `/owner/setup` Step 5 cutoff time select
  - `/owner/kitchen` Post-Cutoff Owner Override select
  - `/owner/members/mem-amit` Record Payment Mode select

### C.5 Desktop Sidebar Layout Flaws (`1280×800`)
- The `"Switch to Owner Mode"` and `"Switch to Student Mode"` sidebar action buttons wrap onto 2 lines across `/customer/today`, `/customer/passbook`, and `/owner/kitchen`.
- The Next.js dev server indicator (`N` badge) floats directly over Rahul Sharma's profile avatar circle in the lower left corner.

### C.6 Mobile DPDP Text Squeeze (`/customer/account`, `360×800`)
- The `Request Deletion` button is placed inline beside the DPDP compliance disclosure paragraph, squeezing legal compliance text into a narrow, hard-to-read 120px column.
- *Evidence:* `step_40_shot_1_customer_account_deletion_mobile.png`

---

## Section D: Copy, Branding & Production Hygiene (P3)

### D.1 Leaked Developer & Engineering Jargon
- `/terms`: Directly references `"postgres row security"` and `"integer paise"`.
- `/owner/setup` (Sidebar & Step 3): Exposes internal database architecture: `"Half/Full prices in paise"` and `"Stored accurately as integer paise in Postgres"`.
- `/owner/members/mem-amit`: Displays a technical `"Paise Ledger Audit"` table header.

### D.2 Inconsistent Entity Names, Slugs & UPI IDs
- **Mess Name Inconsistency:**
  - `Annapurna Tiffin & Mess` (`/customer/passbook`, `/owner/kitchen`, `/owner/settings`, `/owner/standee`)
  - `Annapurna Tiffin Service` (`/customer/today`, `/owner/kitchen` checklist, `/owner/dues`)
  - `Annapurna Tiffin (Pune)` (`/` landing demo card)
  - `*Annapurna Mess*` (`/owner/dues` WhatsApp reminder modal template)
- **Account Identity Mismatch on `/owner/dues`:** The left sidebar labels student `Rahul Sharma` as the `Owner Account` instead of `Ramesh Patil`.
- **Join URL Mismatch:** `/owner/setup` hardcodes `https://messkhata.in/join/annapurna-tiffin-mess`, `/owner/settings` hardcodes `https://messkhata.in/join/annapurna-tiffin`, and `/owner/standee` prints `http://localhost:3000/join/annapurna-tiffin`.
- **UPI VPA Mismatch:** `/owner/settings` displays `ramesh.patil@okaxis`, whereas the `/owner/dues` WhatsApp template hardcodes `annapurna@okaxis`.

### D.3 Misleading Copy & Leftover Demo Strings
- **Vegetarian Badge Conflict on `/`:** Displays `"Wednesday Chicken Thali"` inside a container badged `"Pure Veg & Fresh"`.
- **Outdated Special Thali Name on `/owner/menu`:** Dinner special thali is labeled `"Wednesday Chicken Special Thali"` while viewing Thursday, 26 Nov.
- **False Passwordless Badge on `/login`:** Header badge boasts `"Passwordless Sign-In"` while the page provides a prominent `Password` tab for email/password authentication.
- **Unauthenticated Security Claim on `/customer/account`:** Claims `"Encrypted session secured with Supabase Auth"` even when running in unauthenticated fallback mode.
- **Incorrect Code Format Hint on `/owner/standee`:** Reads `"Or Enter 6-Digit Code on MessKhata.in"` for alphanumeric code `ANNAP1` (5 characters).
- **Lowercase Values in Owner Dues Modal:** Payment mode options display uncapitalized strings (`cash`, `other`).
- **Exposed Test Data in Public Routes:** `/join` and `/login` expose `"Quick fill Demo Student Email"` and `"Instant Testing Personas (Demo)"` in public-facing views.
- **Exposed Dev Showcase in Production Navbar:** The top navbar and hero body prominently link to the `/design` showcase route.

---

## Prioritized Implementation Action Plan

| Phase | Category | Focus Area | Key Targets |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **P0** | **Backend Persistence & Query Integrity** | Fix `2026-11-31` date overflow query bug; wire `/customer/today`, `/owner/kitchen`, `/owner/members`, and `/owner/dues` to real Supabase tables with session auth; fix 403 demo login. |
| **Phase 2** | **P0 & P1** | **QR Standee & Navigation Framing** | Replace fake 7×7 SVG with real dynamic UPI QR generator; add missing left/bottom navigation to `/owner/members`, `/owner/menu`, `/owner/dues`. |
| **Phase 3** | **P1 & P2** | **Responsive & Layout Polish** | Eliminate horizontal scroll on `/` at 360px; fix button wrapping and header squeeze on `/owner/settings` and vacation drawer; add `appearance-none` to all `<select>` inputs. |
| **Phase 4** | **P3** | **Brand Consistency & Copy Cleanliness** | Standardize mess entity names/UPI VPAs across pages; remove engineering jargon ("paise", "postgres"); hide `/design` links in production. |
