/**
 * Special Meal (₹120 Chicken Thali) Simulation & Verification Script
 * 
 * 1 Owner: Dipesh Yadav (owner.dipesh@messkhata.test / MessKhata@2026)
 * Mess: Dipesh Monthly Mess (DIP001)
 * 2 Students:
 *   - Student #1: Aarav Patil (student1.dipesh@messkhata.test / Student@2026) - Pay-Per-Meal
 *   - Student #2: Rohan Kulkarni (student2.dipesh@messkhata.test / Student@2026) - Monthly Flat (₹4,200)
 * Simulation Period: October 1, 2026 – October 31, 2026 + Today IST (2026-11-27)
 */

import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

// 1. Read environment credentials from .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const urlMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/);
const keyMatch = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/);

const supabaseUrl = urlMatch ? urlMatch[1].trim() : "";
const serviceRoleKey = keyMatch ? keyMatch[1].trim() : "";

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing SUPABASE credentials in .env.local");
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const OWNER_EMAIL = "owner.dipesh@messkhata.test";
const OWNER_PASSWORD = "MessKhata@2026";
const STUDENT1_EMAIL = "student1.dipesh@messkhata.test";
const STUDENT2_EMAIL = "student2.dipesh@messkhata.test";
const STUDENT_PASSWORD = "Student@2026";

const SPECIAL_DATES = [
  "2026-10-04",
  "2026-10-07",
  "2026-10-11",
  "2026-10-14",
  "2026-10-18",
  "2026-10-21",
  "2026-10-25",
  "2026-10-28",
];

const SPECIAL_CHICKEN_DISHES = [
  "Special Chicken Masala Thali",
  "Chicken Curry",
  "3 Tandoori Roti",
  "Jeera Rice",
  "Salad",
];

const REGULAR_LUNCH_DISHES = [
  "Dal Tadka",
  "Paneer Butter Masala",
  "Jeera Rice",
  "Chapati (3)",
  "Kachumber Salad",
];

const REGULAR_DINNER_DISHES = [
  "Sev Bhaji (Khandeshi)",
  "Moong Dal",
  "Phulka (3)",
  "Steamed Rice",
  "Pickle",
];

async function runSpecialSimulation() {
  console.log("\n========================================================");
  console.log("🍗 STARTING SPECIAL MEAL (₹120) SIMULATION & VERIFICATION");
  console.log("========================================================\n");

  // 1. Clean previous test accounts & mess if existing
  console.log("Cleaning any previous test records for clean start...");
  const { data: existingUsers } = await admin.auth.admin.listUsers();
  const testUsers = (existingUsers?.users || []).filter(
    (u) =>
      u.email === OWNER_EMAIL ||
      u.email === STUDENT1_EMAIL ||
      u.email === STUDENT2_EMAIL
  );

  for (const u of testUsers) {
    // Delete public memberships / profiles / messes
    await admin.from("notifications").delete().eq("user_id", u.id);
    await admin.from("memberships").delete().eq("customer_id", u.id);
    await admin.from("profiles").delete().eq("id", u.id);
    await admin.auth.admin.deleteUser(u.id);
  }

  const { data: existingMess } = await admin
    .from("messes")
    .select("id")
    .eq("slug", "dipesh-monthly-mess")
    .maybeSingle();

  if (existingMess?.id) {
    const messId = existingMess.id;
    await admin.from("notifications").delete().eq("mess_id", messId);
    await admin.from("ledger_entries").delete().eq("mess_id", messId);
    await admin.from("meal_entries").delete().eq("mess_id", messId);
    await admin.from("menus").delete().eq("mess_id", messId);
    await admin.from("memberships").delete().eq("mess_id", messId);
    await admin.from("portion_types").delete().eq("mess_id", messId);
    await admin.from("meal_slots").delete().eq("mess_id", messId);
    await admin.from("mess_open_days").delete().eq("mess_id", messId);
    await admin.from("plans").delete().eq("mess_id", messId);
    await admin.from("messes").delete().eq("id", messId);
  }

  // 2. Create Owner Account
  console.log(`Creating owner: ${OWNER_EMAIL}`);
  const { data: ownerAuth, error: ownerAuthErr } = await admin.auth.admin.createUser({
    email: OWNER_EMAIL,
    password: OWNER_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Dipesh Yadav", role: "owner" },
  });
  if (ownerAuthErr || !ownerAuth.user) {
    throw new Error(`Failed to create owner user: ${ownerAuthErr?.message}`);
  }
  const ownerId = ownerAuth.user.id;

  await admin.from("profiles").upsert({
    id: ownerId,
    full_name: "Dipesh Yadav",
    phone: "9876543210",
    active_role: "owner",
  });

  // 3. Register "Dipesh Monthly Mess"
  console.log(`Registering "Dipesh Monthly Mess" (Join code: DIP001)...`);
  const { data: messData, error: messErr } = await admin
    .from("messes")
    .insert({
      owner_id: ownerId,
      name: "Dipesh Monthly Mess",
      slug: "dipesh-monthly-mess",
      join_code: "DIP001",
      address: "Near Campus Gate, University Road, Pune",
      area_landmark: "Opposite Modern College",
      phone: "9876543210",
      upi_id: "dipesh.mess@upi",
      is_public: true,
      is_published: true,
      walk_in_mode: true,
      allow_pause: true,
    })
    .select()
    .single();

  if (messErr || !messData) {
    throw new Error(`Failed to register mess: ${messErr?.message}`);
  }
  const messId = messData.id;

  // 4. Create Meal Slots: Lunch & Dinner
  console.log("Configuring slots: Lunch (12:30 PM, Cutoff 10:30 AM) & Dinner (8:00 PM, Cutoff 6:00 PM)...");
  const slotConfigs = [
    {
      name: "Lunch",
      start_time: "12:30",
      end_time: "14:30",
      cutoff_type: "hours_before",
      cutoff_hours: 2,
      cutoff_time: "10:30",
      sort_order: 1,
      is_active: true,
    },
    {
      name: "Dinner",
      start_time: "20:00",
      end_time: "22:00",
      cutoff_type: "hours_before",
      cutoff_hours: 2,
      cutoff_time: "18:00",
      sort_order: 2,
      is_active: true,
    },
  ];

  let lunchSlotId = "";
  let dinnerSlotId = "";
  let lunchPortionId = "";
  let dinnerPortionId = "";

  for (const s of slotConfigs) {
    const { data: slot, error: sErr } = await admin
      .from("meal_slots")
      .insert({ mess_id: messId, ...s })
      .select()
      .single();
    if (sErr || !slot) throw new Error(`Slot insert failed (${s.name}): ${sErr?.message}`);

    const { data: halfP } = await admin
      .from("portion_types")
      .insert({
        mess_id: messId,
        slot_id: slot.id,
        name: "Half Diet",
        price_paise: 6000,
        is_default: false,
      })
      .select()
      .single();

    const { data: fullP } = await admin
      .from("portion_types")
      .insert({
        mess_id: messId,
        slot_id: slot.id,
        name: "Full Diet",
        price_paise: 8000,
        is_default: true,
      })
      .select()
      .single();

    if (s.name === "Lunch") {
      lunchSlotId = slot.id;
      lunchPortionId = fullP!.id;
    } else {
      dinnerSlotId = slot.id;
      dinnerPortionId = fullP!.id;
    }
  }

  // 5. Open Days (Monday - Sunday)
  const openDays = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    mess_id: messId,
    day_of_week: day,
    is_open: true,
  }));
  await admin.from("mess_open_days").insert(openDays);

  // 7. Billing Plans
  console.log("Configuring plans: Pay-Per-Meal & Monthly Flat Package (₹4,200)...");
  const { data: payPerMealPlan, error: pErr } = await admin
    .from("plans")
    .insert({
      mess_id: messId,
      name: "Pay As You Eat",
      type: "pay_per_meal",
      price_paise: null,
      skip_credit_enabled: false,
      billing_rule: {},
      is_active: true,
    })
    .select()
    .single();
  if (pErr || !payPerMealPlan) throw new Error(`Pay-per-meal plan failed: ${pErr?.message}`);

  const { data: monthlyPlan, error: mErr } = await admin
    .from("plans")
    .insert({
      mess_id: messId,
      name: "Monthly Flat Package",
      type: "monthly",
      price_paise: 420000, // ₹4,200
      skip_credit_enabled: true,
      skip_credit_rule: {
        enabled: true,
        creditPerSkipPaise: 5000,
        maxSkipsPerCycle: 8,
        credit_per_skip_paise: 5000,
        max_skips_per_cycle: 8,
      },
      billing_rule: { cycle_days: 31, slots: ["Lunch", "Dinner"] },
      is_active: true,
    })
    .select()
    .single();
  if (mErr || !monthlyPlan) throw new Error(`Monthly plan failed: ${mErr?.message}`);

  const payPerMealPlanId = payPerMealPlan.id;
  const monthlyPlanId = monthlyPlan.id;

  // 8. Create 2 Students
  console.log(`Creating Student #1 (Pay-Per-Meal): ${STUDENT1_EMAIL}`);
  const { data: student1Auth, error: s1Err } = await admin.auth.admin.createUser({
    email: STUDENT1_EMAIL,
    password: STUDENT_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Aarav Patil", role: "customer" },
  });
  if (s1Err || !student1Auth.user) throw new Error(`Failed to create Student 1: ${s1Err?.message}`);
  const student1Id = student1Auth.user.id;
  await admin.from("profiles").upsert({
    id: student1Id,
    full_name: "Aarav Patil",
    phone: "9876543201",
    active_role: "customer",
  });

  console.log(`Creating Student #2 (Monthly Plan): ${STUDENT2_EMAIL}`);
  const { data: student2Auth, error: s2Err } = await admin.auth.admin.createUser({
    email: STUDENT2_EMAIL,
    password: STUDENT_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Rohan Kulkarni", role: "customer" },
  });
  if (s2Err || !student2Auth.user) throw new Error(`Failed to create Student 2: ${s2Err?.message}`);
  const student2Id = student2Auth.user.id;
  await admin.from("profiles").upsert({
    id: student2Id,
    full_name: "Rohan Kulkarni",
    phone: "9876543202",
    active_role: "customer",
  });

  // 9. Memberships
  console.log("Enrolling students into Dipesh Monthly Mess memberships...");
  const { data: mem1, error: mem1Err } = await admin
    .from("memberships")
    .insert({
      mess_id: messId,
      customer_id: student1Id,
      plan_id: payPerMealPlanId,
      status: "approved",
      default_portions: { Lunch: "Full Diet", Dinner: "Full Diet" },
      join_note: "Student 1 - Pay Per Meal",
      joined_at: "2026-10-01T00:00:00Z",
      approved_at: "2026-10-01T00:00:00Z",
    })
    .select()
    .single();
  if (mem1Err || !mem1) throw new Error(`Membership 1 failed: ${mem1Err?.message}`);

  const { data: mem2, error: mem2Err } = await admin
    .from("memberships")
    .insert({
      mess_id: messId,
      customer_id: student2Id,
      plan_id: monthlyPlanId,
      status: "approved",
      default_portions: { Lunch: "Full Diet", Dinner: "Full Diet" },
      join_note: "Student 2 - Monthly Plan",
      joined_at: "2026-10-01T00:00:00Z",
      approved_at: "2026-10-01T00:00:00Z",
    })
    .select()
    .single();
  if (mem2Err || !mem2) throw new Error(`Membership 2 failed: ${mem2Err?.message}`);

  const mem1Id = mem1.id;
  const mem2Id = mem2.id;

  // 10. Populate Menus for October 1–31, 2026
  console.log("Populating Menus for all 31 days of October 2026 + 8 Chicken Specials...");
  const menuRows: any[] = [];
  for (let day = 1; day <= 31; day++) {
    const dayStr = day < 10 ? `0${day}` : `${day}`;
    const date = `2026-10-${dayStr}`;

    // Lunch Menu (Regular)
    menuRows.push({
      mess_id: messId,
      slot_id: lunchSlotId,
      date,
      items: REGULAR_LUNCH_DISHES,
      is_special: false,
      special_price: null,
      special_price_paise: null,
      apply_special_surcharge_to_monthly: false,
      is_published: true,
    });

    // Dinner Menu
    const isSpecialDate = SPECIAL_DATES.includes(date);
    if (isSpecialDate) {
      // First 4 dates (Oct 4, 7, 11, 14): Included for monthly (surcharge = false)
      // Next 4 dates (Oct 18, 21, 25, 28): Surcharge for monthly (surcharge = true)
      const isSurchargeDate = ["2026-10-18", "2026-10-21", "2026-10-25", "2026-10-28"].includes(date);
      menuRows.push({
        mess_id: messId,
        slot_id: dinnerSlotId,
        date,
        items: SPECIAL_CHICKEN_DISHES,
        is_special: true,
        special_label: "Special Chicken Masala Thali",
        special_price: 120,
        special_price_paise: 12000,
        apply_special_surcharge_to_monthly: isSurchargeDate,
        is_published: true,
      });
    } else {
      menuRows.push({
        mess_id: messId,
        slot_id: dinnerSlotId,
        date,
        items: REGULAR_DINNER_DISHES,
        is_special: false,
        special_price: null,
        special_price_paise: null,
        apply_special_surcharge_to_monthly: false,
        is_published: true,
      });
    }
  }

  // Also publish Today IST (2026-11-27) menus
  const TODAY_IST = "2026-11-27";
  menuRows.push({
    mess_id: messId,
    slot_id: lunchSlotId,
    date: TODAY_IST,
    items: REGULAR_LUNCH_DISHES,
    is_special: false,
    special_price: null,
    special_price_paise: null,
    apply_special_surcharge_to_monthly: false,
    is_published: true,
  });
  menuRows.push({
    mess_id: messId,
    slot_id: dinnerSlotId,
    date: TODAY_IST,
    items: SPECIAL_CHICKEN_DISHES,
    is_special: true,
    special_label: "Special Chicken Masala Thali",
    special_price: 120,
    special_price_paise: 12000,
    apply_special_surcharge_to_monthly: true,
    is_published: true,
  });

  await admin.from("menus").upsert(menuRows, { onConflict: "mess_id,date,slot_id" });

  // 11. Meal Entries for October 1–31, 2026
  console.log("Generating October meal entries & passbook items for Student 1 and Student 2...");
  const mealEntries: any[] = [];
  const ledgerEntries: any[] = [];

  // ==========================================
  // Student #1: Pay-Per-Meal Plan
  // ==========================================
  // Lunches: 31 days (30 eaten @ ₹80, 1 skipped on Oct 10 @ ₹0)
  // Dinners: 31 days
  //   - 8 Specials:
  //       5 eaten (Oct 4, 7, 11, 18, 21) @ ₹120 = ₹600
  //       3 skipped (Oct 14, 25, 28) @ ₹0 = ₹0
  //   - 23 Regular Dinners:
  //       22 eaten @ ₹80 = ₹1,760
  //       1 skipped (Oct 20) @ ₹0 = ₹0
  // Total charges = 30*80 + 22*80 + 5*120 = 2400 + 1760 + 600 = ₹4,760
  // Partial UPI Payment on Oct 16: ₹2,500
  // Net Due = ₹4,760 - ₹2,500 = ₹2,260.

  let s1ExpectedTotalPaise = 0;

  for (let day = 1; day <= 31; day++) {
    const dayStr = day < 10 ? `0${day}` : `${day}`;
    const date = `2026-10-${dayStr}`;

    // LUNCH
    const isLunchSkip = date === "2026-10-10";
    mealEntries.push({
      mess_id: messId,
      membership_id: mem1Id,
      slot_id: lunchSlotId,
      portion_type_id: lunchPortionId,
      date,
      status: isLunchSkip ? "skipped" : "eaten",
      is_special_opt_in: false,
      unit_price: isLunchSkip ? 0 : 80,
      price_paise_snapshot: isLunchSkip ? 0 : 8000,
      override_note: isLunchSkip ? "Skipped before cutoff (₹0 charge)" : "Lunch - Full Diet (₹80)",
    });

    if (!isLunchSkip) {
      ledgerEntries.push({
        mess_id: messId,
        membership_id: mem1Id,
        type: "charge",
        amount_paise: 8000,
        date,
        note: "Daily Meal - Lunch (₹80)",
        method: "system",
        created_by: ownerId,
      });
      s1ExpectedTotalPaise += 8000;
    }

    // DINNER
    const isSpecialDate = SPECIAL_DATES.includes(date);
    if (isSpecialDate) {
      const isSpecialSkip = ["2026-10-14", "2026-10-25", "2026-10-28"].includes(date);
      mealEntries.push({
        mess_id: messId,
        membership_id: mem1Id,
        slot_id: dinnerSlotId,
        portion_type_id: dinnerPortionId,
        date,
        status: isSpecialSkip ? "skipped" : "eaten",
        is_special_opt_in: !isSpecialSkip,
        unit_price: isSpecialSkip ? 0 : 120,
        price_paise_snapshot: isSpecialSkip ? 0 : 12000,
        override_note: isSpecialSkip
          ? "Special Meal Skipped before cutoff (₹0 charge)"
          : "Special Meal (Special Chicken Masala Thali) - ₹120",
      });

      if (!isSpecialSkip) {
        ledgerEntries.push({
          mess_id: messId,
          membership_id: mem1Id,
          type: "charge",
          amount_paise: 12000,
          date,
          note: "Special Meal (Chicken Masala Thali) - ₹120",
          method: "system",
          created_by: ownerId,
        });
        s1ExpectedTotalPaise += 12000;
      }
    } else {
      const isDinnerSkip = date === "2026-10-20";
      mealEntries.push({
        mess_id: messId,
        membership_id: mem1Id,
        slot_id: dinnerSlotId,
        portion_type_id: dinnerPortionId,
        date,
        status: isDinnerSkip ? "skipped" : "eaten",
        is_special_opt_in: false,
        unit_price: isDinnerSkip ? 0 : 80,
        price_paise_snapshot: isDinnerSkip ? 0 : 8000,
        override_note: isDinnerSkip ? "Skipped before cutoff (₹0 charge)" : "Dinner - Full Diet (₹80)",
      });

      if (!isDinnerSkip) {
        ledgerEntries.push({
          mess_id: messId,
          membership_id: mem1Id,
          type: "charge",
          amount_paise: 8000,
          date,
          note: "Daily Meal - Dinner (₹80)",
          method: "system",
          created_by: ownerId,
        });
        s1ExpectedTotalPaise += 8000;
      }
    }
  }

  // Student #1 Partial Payment: ₹2,500 on Oct 16
  ledgerEntries.push({
    mess_id: messId,
    membership_id: mem1Id,
    type: "payment",
    amount_paise: 250000, // ₹2,500
    date: "2026-10-16",
    method: "upi",
    note: "UPI Payment - Student #1 partial dues settlement",
    created_by: ownerId,
  });

  // ==========================================
  // Student #2: Monthly Flat Package (₹4,200)
  // ==========================================
  // Monthly Flat Base: ₹4,200 charged on Oct 1
  // Payment: ₹4,200 paid on Oct 1
  // First 4 specials (Oct 4, 7, 11, 14): Included mode -> ₹0 extra
  // Next 4 specials (Oct 18, 21, 25, 28): Surcharge mode (+₹40 extra)
  //   - Eats 2 (Oct 18, 21) -> +₹40 extra each (+₹80 total surcharge)
  //   - Skips 2 (Oct 25, 28) -> ₹0 extra
  // Total Billed = ₹4,200 + ₹80 = ₹4,280
  // Paid = ₹4,200
  // Net Due = ₹80.

  ledgerEntries.push({
    mess_id: messId,
    membership_id: mem2Id,
    type: "charge",
    amount_paise: 420000, // ₹4,200
    date: "2026-10-01",
    note: "Monthly Flat Package (October 2026)",
    method: "system",
    created_by: ownerId,
  });

  ledgerEntries.push({
    mess_id: messId,
    membership_id: mem2Id,
    type: "payment",
    amount_paise: 420000, // ₹4,200
    date: "2026-10-01",
    method: "upi",
    note: "Payment via UPI - Monthly Subscription (Oct 2026)",
    created_by: ownerId,
  });

  for (let day = 1; day <= 31; day++) {
    const dayStr = day < 10 ? `0${day}` : `${day}`;
    const date = `2026-10-${dayStr}`;

    // LUNCH (All eaten, covered under ₹4,200 package)
    mealEntries.push({
      mess_id: messId,
      membership_id: mem2Id,
      slot_id: lunchSlotId,
      portion_type_id: lunchPortionId,
      date,
      status: "eaten",
      is_special_opt_in: false,
      unit_price: 0,
      price_paise_snapshot: 0,
      override_note: "Monthly Package Included",
    });

    // DINNER
    const isSpecialDate = SPECIAL_DATES.includes(date);
    if (isSpecialDate) {
      const isIncludedSpecial = ["2026-10-04", "2026-10-07", "2026-10-11", "2026-10-14"].includes(date);
      const isEatenSurchargeSpecial = ["2026-10-18", "2026-10-21"].includes(date);
      const isSkippedSurchargeSpecial = ["2026-10-25", "2026-10-28"].includes(date);

      if (isIncludedSpecial) {
        mealEntries.push({
          mess_id: messId,
          membership_id: mem2Id,
          slot_id: dinnerSlotId,
          portion_type_id: dinnerPortionId,
          date,
          status: "eaten",
          is_special_opt_in: true,
          unit_price: 0,
          price_paise_snapshot: 0,
          override_note: "Special Meal (Included in Monthly Plan)",
        });
      } else if (isEatenSurchargeSpecial) {
        mealEntries.push({
          mess_id: messId,
          membership_id: mem2Id,
          slot_id: dinnerSlotId,
          portion_type_id: dinnerPortionId,
          date,
          status: "eaten",
          is_special_opt_in: true,
          unit_price: 40,
          price_paise_snapshot: 4000,
          override_note: "Special Meal Surcharge (+₹40)",
        });

        ledgerEntries.push({
          mess_id: messId,
          membership_id: mem2Id,
          type: "charge",
          amount_paise: 4000, // ₹40
          date,
          note: "Special Meal Surcharge (+₹40)",
          method: "system",
          created_by: ownerId,
        });
      } else if (isSkippedSurchargeSpecial) {
        mealEntries.push({
          mess_id: messId,
          membership_id: mem2Id,
          slot_id: dinnerSlotId,
          portion_type_id: dinnerPortionId,
          date,
          status: "skipped",
          is_special_opt_in: false,
          unit_price: 0,
          price_paise_snapshot: 0,
          override_note: "Special Meal Skipped before cutoff (₹0 surcharge)",
        });
      }
    } else {
      // Regular dinner (Covered under monthly package)
      mealEntries.push({
        mess_id: messId,
        membership_id: mem2Id,
        slot_id: dinnerSlotId,
        portion_type_id: dinnerPortionId,
        date,
        status: "eaten",
        is_special_opt_in: false,
        unit_price: 0,
        price_paise_snapshot: 0,
        override_note: "Monthly Package Included",
      });
    }
  }

  // ==========================================
  // Today's Live Date Entries (2026-11-27)
  // ==========================================
  // Both students have Dinner scheduled: Special Chicken Thali (₹120)
  mealEntries.push({
    mess_id: messId,
    membership_id: mem1Id,
    slot_id: dinnerSlotId,
    portion_type_id: dinnerPortionId,
    date: TODAY_IST,
    status: "expected",
    is_special_opt_in: true,
    unit_price: 120,
    price_paise_snapshot: 12000,
    override_note: "Special Meal (Special Chicken Masala Thali) - ₹120",
  });

  mealEntries.push({
    mess_id: messId,
    membership_id: mem2Id,
    slot_id: dinnerSlotId,
    portion_type_id: dinnerPortionId,
    date: TODAY_IST,
    status: "expected",
    is_special_opt_in: true,
    unit_price: 40,
    price_paise_snapshot: 4000,
    override_note: "Special Meal Surcharge (+₹40)",
  });

  // Batch insert meal entries & ledger entries
  console.log(`Inserting ${mealEntries.length} meal entries and ${ledgerEntries.length} ledger entries...`);
  // Insert in batches of 500
  for (let i = 0; i < mealEntries.length; i += 500) {
    const chunk = mealEntries.slice(i, i + 500);
    const { error: meErr } = await admin.from("meal_entries").insert(chunk);
    if (meErr) throw new Error(`Meal entries batch error: ${meErr.message}`);
  }

  const { error: leErr } = await admin.from("ledger_entries").insert(ledgerEntries);
  if (leErr) throw new Error(`Ledger entries insert error: ${leErr.message}`);

  // 12. Create Live Notifications for Today
  console.log("Broadcasting Special Meal Notifications...");
  await admin.from("notifications").insert([
    {
      mess_id: messId,
      user_id: student1Id,
      type: "menu_published",
      title: "Special Feast Menu Published! 🌟",
      message: "Tonight's Dinner: Special Chicken Masala Thali (₹120) published. Skip before 06:00 PM if not eating.",
      action_url: "/customer/today",
      metadata: { isSpecial: true, specialPrice: 120, slotName: "Dinner" },
      is_read: false,
    },
    {
      mess_id: messId,
      user_id: student2Id,
      type: "menu_published",
      title: "Special Feast Menu Published! 🌟",
      message: "Tonight's Dinner: Special Chicken Masala Thali (+₹40 extra) published. Skip before 06:00 PM if not eating.",
      action_url: "/customer/today",
      metadata: { isSpecial: true, specialPrice: 120, slotName: "Dinner" },
      is_read: false,
    },
    {
      mess_id: messId,
      user_id: ownerId,
      type: "menu_published",
      title: "Special Dinner Published",
      message: "Special Chicken Masala Thali (₹120) published for tonight's dinner.",
      action_url: "/owner/kitchen",
      metadata: { isSpecial: true, specialPrice: 120, slotName: "Dinner" },
      is_read: false,
    },
  ]);

  // ==========================================
  // PROGRAMMATIC AUDIT & ASSERTIONS
  // ==========================================
  console.log("\n========================================================");
  console.log("🔍 RUNNING AUTOMATED AUDIT & RECONCILIATION");
  console.log("========================================================\n");

  // Audit Student #1
  const { data: s1Ledger } = await admin
    .from("ledger_entries")
    .select("type, amount_paise")
    .eq("membership_id", mem1Id);

  let s1Charges = 0;
  let s1Payments = 0;
  s1Ledger?.forEach((row: any) => {
    if (row.type === "charge") s1Charges += row.amount_paise;
    if (row.type === "payment") s1Payments += row.amount_paise;
  });
  const s1NetDue = s1Charges - s1Payments;

  console.log(`Student #1 (Pay-Per-Meal):`);
  console.log(`  - Total Charges: ₹${s1Charges / 100} (Expected: ₹4,760)`);
  console.log(`  - Total Payments: ₹${s1Payments / 100} (Expected: ₹2,500)`);
  console.log(`  - Net Balance Due: ₹${s1NetDue / 100} (Expected: ₹2,260)`);

  if (s1Charges !== 476000 || s1Payments !== 250000 || s1NetDue !== 226000) {
    throw new Error(`Student 1 ledger reconciliation mismatch! Got ₹${s1NetDue / 100}, expected ₹2,260`);
  }

  // Audit Student #2
  const { data: s2Ledger } = await admin
    .from("ledger_entries")
    .select("type, amount_paise")
    .eq("membership_id", mem2Id);

  let s2Charges = 0;
  let s2Payments = 0;
  s2Ledger?.forEach((row: any) => {
    if (row.type === "charge") s2Charges += row.amount_paise;
    if (row.type === "payment") s2Payments += row.amount_paise;
  });
  const s2NetDue = s2Charges - s2Payments;

  console.log(`\nStudent #2 (Monthly Plan):`);
  console.log(`  - Total Charges: ₹${s2Charges / 100} (Expected: ₹4,280 = ₹4,200 base + 2 x ₹40 surcharge)`);
  console.log(`  - Total Payments: ₹${s2Payments / 100} (Expected: ₹4,200)`);
  console.log(`  - Net Balance Due: ₹${s2NetDue / 100} (Expected: ₹80)`);

  if (s2Charges !== 428000 || s2Payments !== 420000 || s2NetDue !== 8000) {
    throw new Error(`Student 2 ledger reconciliation mismatch! Got ₹${s2NetDue / 100}, expected ₹80`);
  }

  // Audit Today's Kitchen Live Headcount
  const { data: todayMeals } = await admin
    .from("meal_entries")
    .select("id, status, price_paise_snapshot, is_special_opt_in")
    .eq("mess_id", messId)
    .eq("date", TODAY_IST)
    .eq("slot_id", dinnerSlotId);

  const specialPlatesCount = (todayMeals || []).filter((m: any) => m.is_special_opt_in || m.price_paise_snapshot > 0).length;
  console.log(`\nToday's Live Headcount (${TODAY_IST} Dinner):`);
  console.log(`  - Special Plates to Cook: ${specialPlatesCount} (Expected: 2)`);

  if (specialPlatesCount !== 2) {
    throw new Error(`Special plates count mismatch! Got ${specialPlatesCount}, expected 2`);
  }

  console.log("\n========================================================");
  console.log("✅ ALL SIMULATION DATA SEEDED & RECONCILED WITH 100% ACCURACY!");
  console.log("========================================================\n");
}

runSpecialSimulation()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("FATAL SIMULATION ERROR:", err);
    process.exit(1);
  });
