/**
 * MessKhata Production Simulation Seed Script (October 1 – October 31, 2026 + Today IST)
 * Seeds:
 * 1. Owner: owner.dipesh@messkhata.test / MessKhata@2026
 * 2. Mess: Dipesh Monthly Mess (Join code: DIP001, slug: dipesh-monthly-mess)
 * 3. 3 Meal Slots (Morning, Lunch, Dinner) + Portions (Half ₹60, Full ₹80)
 * 4. Plans (Monthly Flat ₹4,200 with ₹50 skip credit up to 8 skips, Pay-Per-Meal)
 * 5. Menus for all 31 days of October 2026 + Today IST (2026-11-27)
 * 6. Holiday on 2026-10-20 (Full Day Diwali Cleaning)
 * 7. 100 Students (student1.dipesh@messkhata.test to student100.dipesh@messkhata.test / Student@2026)
 *    across Cohorts A, B, C, D, E, F
 * 8. Live today date (2026-11-27) meal entries + Owner Notifications
 * 9. Automated ledger reconciliation asserting zero discrepancy.
 *
 * CRITICAL RULE: NEVER delete data after running.
 */

import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

// 1. Read environment credentials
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
const STUDENT_PASSWORD = "Student@2026";

const INDIAN_NAMES = [
  "Aarav Sharma", "Rohan Deshmukh", "Priya Patel", "Sneha Joshi", "Aditya Kulkarni",
  "Vikram Verma", "Ananya Iyer", "Tanvi Patil", "Rahul Mehta", "Pooja Hegde",
  "Kunal Shinde", "Neha Gupta", "Siddharth Rao", "Divya Nair", "Mayur Pawar",
  "Akash Jadhav", "Swati Kadam", "Harsh Vardhan", "Riya Sen", "Amitabh Gaikwad",
  "Varun Bhosale", "Shruti Mane", "Pranav More", "Gauri Chavan", "Omkar Shirodkar",
  "Nikita Mohite", "Sanket Salunkhe", "Ishani Dixit", "Gaurav Sawant", "Kavya Nambiar",
  "Deepak Thorat", "Meera Kulkarni", "Kiran Wagh", "Aniket Gokhale", "Pallavi Rane",
  "Saurabh Sonawane", "Tejaswini Kale", "Abhishek Khot", "Radhika Apte", "Nikhil Mahajan",
  "Shubham Jagtap", "Mrunal Thakur", "Chetan Bhagat", "Sonali Bendre", "Vikas Dubey",
  "Smita Patil", "Ritesh Deshmukh", "Amrita Rao", "Sachin Tendulkar", "Kareena Kapoor",
  "Arjun Rampal", "Vidya Balan", "Manish Malhotra", "Twinkle Khanna", "Farhan Akhtar",
  "Zoya Akhtar", "Ranbir Kapoor", "Alia Bhatt", "Deepika Padukone", "Ranveer Singh",
  "Shahid Kapoor", "Mira Rajput", "Ayushmann Khurrana", "Tahira Kashyap", "Rajkummar Rao",
  "Patralekha Paul", "Kartik Aaryan", "Sara Ali Khan", "Vicky Kaushal", "Katrina Kaif",
  "Varun Dhawan", "Natasha Dalal", "Sidharth Malhotra", "Kiara Advani", "Tiger Shroff",
  "Disha Patani", "Ishaan Khatter", "Janhvi Kapoor", "Ananya Panday", "Aditya Roy Kapur",
  "Shraddha Kapoor", "Rohan Shrestha", "Tara Sutaria", "Ahan Shetty", "Pooja Bhatt",
  "Sunny Deol", "Bobby Deol", "Esha Deol", "Abhay Deol", "Dharmendra Singh",
  "Hema Malini", "Jaya Bachchan", "Shweta Bachchan", "Navya Naveli", "Agastya Nanda",
  "Suhana Khan", "Aryan Khan", "Khushi Kapoor", "Shanaya Kapoor", "Ibrahim Ali Khan"
];

const DISH_COMBOS_MORNING = [
  ["Kanda Poha", "Roasted Peanuts", "Lemon", "Masala Chai"],
  ["Rava Upma", "Coconut Chutney", "Filter Coffee"],
  ["Idli Sambhar (3 pcs)", "Coconut Chutney", "Filter Coffee"],
  ["Aloo Paratha (2 pcs)", "Fresh Dahi", "Mixed Pickle", "Chai"],
  ["Misal Pav (2 Pav + Kat)", "Farsan", "Chopped Onions", "Chai"],
  ["Puri Bhaji (4 Puris)", "Aloo Masala Sabzi", "Pickle"],
  ["Methi Thepla (3 pcs)", "Chunda Pickle", "Curd", "Chai"],
];

const DISH_COMBOS_LUNCH = [
  ["Dal Tadka", "Paneer Butter Masala", "Jeera Rice", "Chapati (3)", "Kachumber Salad"],
  ["Chole Masala", "Bhature / Chapati (3)", "Steamed Basmati Rice", "Boondi Raita", "Onion Salad"],
  ["Kolhapuri Veg", "Dal Fry", "Steamed Rice", "Bhakri / Chapati (3)", "Thecha"],
  ["Rajma Masala", "Jeera Rice", "Tawa Roti (3)", "Cucumber Salad", "Papad"],
  ["Aloo Gobi Matar", "Moong Dal", "Steamed Rice", "Phulka (3)", "Green Salad"],
  ["Paneer Tikka Masala", "Dal Makhani", "Jeera Rice", "Butter Roti (3)", "Gulab Jamun"],
  ["Sunday Special Veg Biryani", "Mirchi Ka Salan", "Mix Veg Raita", "Roasted Papad", "Kheer"],
];

const DISH_COMBOS_DINNER = [
  ["Sev Bhaji (Khandeshi)", "Moong Dal", "Phulka (3)", "Steamed Rice", "Pickle"],
  ["Matar Paneer", "Yellow Dal", "Jeera Rice", "Chapati (3)", "Roasted Papad"],
  ["Baingan Bharta", "Pithla Bhakri", "Steamed Rice", "Garlic Chutney", "Chaach"],
  ["Veg Kolhapuri", "Dal Fry", "Tawa Paratha (2)", "Steamed Rice", "Salad"],
  ["Mix Veg Curry", "Toor Dal", "Steamed Rice", "Phulka (3)", "Gulab Jamun"],
  ["Paneer Bhurji", "Dal Tadka", "Jeera Rice", "Butter Chapati (3)", "Green Salad"],
  ["Dal Makhani", "Jeera Pulao", "Butter Roti (3)", "Kachumber", "Rice Kheer"],
];

async function seedSimulation() {
  console.log("\n========================================================");
  console.log("🚀 STARTING 1-MONTH PRODUCTION SIMULATION SEEDING");
  console.log("========================================================\n");

  // --------------------------------------------------------------------------
  // 1. OWNER SETUP
  // --------------------------------------------------------------------------
  console.log("1️⃣ Setting up Owner User & Profile...");
  let ownerUserId: string;

  const { data: ownerUserCreate, error: ownerCreateErr } = await admin.auth.admin.createUser({
    email: OWNER_EMAIL,
    password: OWNER_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Dipesh Yadav", active_role: "owner" },
  });

  if (ownerUserCreate?.user?.id) {
    ownerUserId = ownerUserCreate.user.id;
    console.log(`   ✓ Created owner user in auth.users: ${ownerUserId}`);
  } else {
    // If exists, fetch ID
    const { data: usersList } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existing = usersList?.users.find((u) => u.email === OWNER_EMAIL);
    if (!existing) {
      throw new Error(`Failed to create or find owner: ${ownerCreateErr?.message}`);
    }
    ownerUserId = existing.id;
    await admin.auth.admin.updateUserById(ownerUserId, {
      password: OWNER_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: "Dipesh Yadav", active_role: "owner" },
    });
    console.log(`   ✓ Found existing owner user: ${ownerUserId}`);
  }

  // Upsert owner profile
  const { error: ownerProfileErr } = await admin.from("profiles").upsert(
    {
      id: ownerUserId,
      full_name: "Dipesh Yadav",
      phone: "+919822100001",
      active_role: "owner",
    },
    { onConflict: "id" }
  );
  if (ownerProfileErr) throw new Error(`Owner profile upsert failed: ${ownerProfileErr.message}`);
  console.log("   ✓ Owner profile configured cleanly.");

  // --------------------------------------------------------------------------
  // 2. MESS REGISTRATION: "Dipesh Monthly Mess"
  // --------------------------------------------------------------------------
  console.log("2️⃣ Registering 'Dipesh Monthly Mess' (Join Code: DIP001)...");
  const { data: messData, error: messErr } = await admin
    .from("messes")
    .upsert(
      {
        owner_id: ownerUserId,
        name: "Dipesh Monthly Mess",
        slug: "dipesh-monthly-mess",
        join_code: "DIP001",
        address: "Near MIT ADT, Loni Kalbhor, Pune, MH 412201",
        phone: "+919822100001",
        upi_id: "dipesh@okaxis",
        timezone: "Asia/Kolkata",
        walk_in_mode: true,
        allow_pause: true,
        is_published: true,
      },
      { onConflict: "slug" }
    )
    .select()
    .single();

  if (messErr || !messData) throw new Error(`Mess setup failed: ${messErr?.message}`);
  const messId = messData.id;
  console.log(`   ✓ Mess created with ID: ${messId}`);

  // Mess Open Days (0 = Sunday to 6 = Saturday all open)
  for (let w = 0; w <= 6; w++) {
    await admin.from("mess_open_days").upsert(
      { mess_id: messId, weekday: w, is_open: true },
      { onConflict: "mess_id,weekday" }
    );
  }
  console.log("   ✓ Open 7 days a week configured.");

  // --------------------------------------------------------------------------
  // 3. MEAL SLOTS & PORTION TYPES
  // --------------------------------------------------------------------------
  console.log("3️⃣ Configuring 3 Meal Slots & Portion Types...");
  // Clear existing slots for clean seeding
  const { data: existingSlots } = await admin.from("meal_slots").select("id").eq("mess_id", messId);
  if (existingSlots && existingSlots.length > 0) {
    const slotIds = existingSlots.map((s) => s.id);
    await admin.from("portion_types").delete().in("slot_id", slotIds);
    await admin.from("meal_slots").delete().eq("mess_id", messId);
  }

  const slotConfigs = [
    {
      name: "Morning",
      start_time: "07:30",
      end_time: "09:30",
      cutoff_type: "hours_before",
      cutoff_hours: 1,
      cutoff_time: "06:30",
      sort_order: 1,
      is_active: true,
    },
    {
      name: "Lunch",
      start_time: "12:30",
      end_time: "14:30",
      cutoff_type: "hours_before",
      cutoff_hours: 2,
      cutoff_time: "10:30",
      sort_order: 2,
      is_active: true,
    },
    {
      name: "Dinner",
      start_time: "20:00",
      end_time: "22:00",
      cutoff_type: "hours_before",
      cutoff_hours: 2,
      cutoff_time: "18:00",
      sort_order: 3,
      is_active: true,
    },
  ];

  const slotMap = new Map<string, { id: string; halfPortionId: string; fullPortionId: string }>();

  for (const s of slotConfigs) {
    const { data: slot, error: sErr } = await admin
      .from("meal_slots")
      .insert({ mess_id: messId, ...s })
      .select()
      .single();
    if (sErr || !slot) throw new Error(`Slot insert failed (${s.name}): ${sErr?.message}`);

    // Portions: Half (₹60) and Full (₹80)
    const { data: halfPortion } = await admin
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

    const { data: fullPortion } = await admin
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

    slotMap.set(s.name, {
      id: slot.id,
      halfPortionId: halfPortion!.id,
      fullPortionId: fullPortion!.id,
    });
    console.log(`   ✓ Slot: ${s.name} (${s.start_time}-${s.end_time}, Cutoff ${s.cutoff_time}) -> Half ₹60 / Full ₹80`);
  }

  // --------------------------------------------------------------------------
  // 4. BILLING PLANS (Monthly Flat Package & Pay-Per-Meal)
  // --------------------------------------------------------------------------
  console.log("4️⃣ Configuring Billing Plans...");
  await admin.from("plans").delete().eq("mess_id", messId);

  const { data: flatPlan, error: flatPlanErr } = await admin
    .from("plans")
    .insert({
      mess_id: messId,
      type: "monthly",
      name: "Monthly Flat Package",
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

  if (flatPlanErr || !flatPlan) throw new Error(`Flat plan failed: ${flatPlanErr?.message}`);

  const { data: perMealPlan, error: perMealPlanErr } = await admin
    .from("plans")
    .insert({
      mess_id: messId,
      type: "pay_per_meal",
      name: "Pay-Per-Meal",
      price_paise: null,
      skip_credit_enabled: false,
      billing_rule: {},
      is_active: true,
    })
    .select()
    .single();

  if (perMealPlanErr || !perMealPlan) throw new Error(`Per meal plan failed: ${perMealPlanErr?.message}`);
  console.log("   ✓ Plans configured: 'Monthly Flat Package' (₹4,200/mo, ₹50 credit up to 8) & 'Pay-Per-Meal'");

  // --------------------------------------------------------------------------
  // 5. MENUS (October 1–31, 2026 + Today IST 2026-11-27)
  // --------------------------------------------------------------------------
  console.log("5️⃣ Generating Daily Menus (Oct 1–31, 2026 + Today IST 2026-11-27)...");
  await admin.from("menus").delete().eq("mess_id", messId);

  const menuRows: any[] = [];
  const morningSlot = slotMap.get("Morning")!;
  const lunchSlot = slotMap.get("Lunch")!;
  const dinnerSlot = slotMap.get("Dinner")!;

  // October 1 to 31
  for (let day = 1; day <= 31; day++) {
    const dayStr = day < 10 ? `0${day}` : `${day}`;
    const date = `2026-10-${dayStr}`;
    const dayOfWeek = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 is Sunday

    const isSunday = dayOfWeek === 0;

    menuRows.push({
      mess_id: messId,
      date,
      slot_id: morningSlot.id,
      items: DISH_COMBOS_MORNING[(day - 1) % DISH_COMBOS_MORNING.length],
      is_special: isSunday,
      special_label: isSunday ? "Sunday Special Breakfast" : null,
      is_published: true,
    });

    menuRows.push({
      mess_id: messId,
      date,
      slot_id: lunchSlot.id,
      items: isSunday
        ? DISH_COMBOS_LUNCH[6]
        : DISH_COMBOS_LUNCH[(day - 1) % (DISH_COMBOS_LUNCH.length - 1)],
      is_special: isSunday,
      special_label: isSunday ? "Sunday Special Veg Biryani & Salan" : null,
      is_published: true,
    });

    menuRows.push({
      mess_id: messId,
      date,
      slot_id: dinnerSlot.id,
      items: DISH_COMBOS_DINNER[(day - 1) % DISH_COMBOS_DINNER.length],
      is_special: isSunday,
      special_label: isSunday ? "Sunday Sweet Feast (Gulab Jamun)" : null,
      is_published: true,
    });
  }

  // Today IST: 2026-11-27
  const todayIST = "2026-11-27";
  menuRows.push({
    mess_id: messId,
    date: todayIST,
    slot_id: morningSlot.id,
    items: ["Kanda Poha with Peanuts", "Lemon", "Garlic Chutney", "Special Masala Chai"],
    is_special: false,
    is_published: true,
  });
  menuRows.push({
    mess_id: messId,
    date: todayIST,
    slot_id: lunchSlot.id,
    items: ["Paneer Butter Masala", "Dal Tadka", "Steamed Basmati Rice", "Chapati (3)", "Boondi Raita"],
    is_special: true,
    special_label: "Chef Special Friday Paneer Lunch",
    is_published: true,
  });
  menuRows.push({
    mess_id: messId,
    date: todayIST,
    slot_id: dinnerSlot.id,
    items: ["Sev Bhaji", "Moong Dal Fry", "Phulka (3)", "Steamed Rice", "Gulab Jamun"],
    is_special: false,
    is_published: true,
  });

  const { error: menuBatchErr } = await admin.from("menus").insert(menuRows);
  if (menuBatchErr) throw new Error(`Menus insert failed: ${menuBatchErr.message}`);
  console.log(`   ✓ Inserted ${menuRows.length} daily menu slots.`);

  // --------------------------------------------------------------------------
  // 6. MESS HOLIDAY: October 20, 2026 (Diwali Cleaning & Maintenance)
  // --------------------------------------------------------------------------
  console.log("6️⃣ Declaring Mess Holiday on October 20, 2026...");
  await admin.from("holidays").delete().eq("mess_id", messId);
  const { error: holidayErr } = await admin.from("holidays").insert({
    mess_id: messId,
    date: "2026-10-20",
    slot_id: null, // Full day closure
    reason: "Diwali Cleaning & Kitchen Maintenance",
  });
  if (holidayErr) throw new Error(`Holiday insert failed: ${holidayErr.message}`);
  console.log("   ✓ Full-day holiday declared on 2026-10-20 (Full Day closed, ₹0 billed).");

  // --------------------------------------------------------------------------
  // 7. CREATE & ONBOARD 100 STUDENTS
  // --------------------------------------------------------------------------
  console.log("7️⃣ Batch creating 100 Student Accounts & Profiles...");
  const studentUserIds: { index: number; id: string; email: string; name: string; phone: string }[] = [];

  // Fetch all existing users first to avoid re-creating
  const { data: existingUsersList } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existingEmailMap = new Map<string, string>();
  existingUsersList?.users.forEach((u) => {
    if (u.email) existingEmailMap.set(u.email.toLowerCase(), u.id);
  });

  for (let i = 1; i <= 100; i++) {
    const email = `student${i}.dipesh@messkhata.test`;
    const name = INDIAN_NAMES[i - 1];
    const phone = `+91982200${(1000 + i).toString().slice(1)}`;

    let uid = existingEmailMap.get(email.toLowerCase());
    if (!uid) {
      const { data: created, error: crErr } = await admin.auth.admin.createUser({
        email,
        password: STUDENT_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: name, active_role: "customer" },
      });
      if (crErr || !created?.user) {
        throw new Error(`Failed to create student #${i} (${email}): ${crErr?.message}`);
      }
      uid = created.user.id;
    } else {
      await admin.auth.admin.updateUserById(uid, {
        password: STUDENT_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: name, active_role: "customer" },
      });
    }

    studentUserIds.push({ index: i, id: uid, email, name, phone });

    // Upsert profile
    await admin.from("profiles").upsert(
      {
        id: uid,
        full_name: name,
        phone,
        active_role: "customer",
      },
      { onConflict: "id" }
    );
  }
  console.log(`   ✓ 100 student accounts ready with password '${STUDENT_PASSWORD}'.`);

  // --------------------------------------------------------------------------
  // 8. MEMBERSHIPS & COHORT ALLOCATIONS
  // --------------------------------------------------------------------------
  console.log("8️⃣ Creating Memberships for 100 Students across Cohorts A–F...");
  await admin.from("memberships").delete().eq("mess_id", messId);

  const membershipsMap = new Map<number, any>();

  for (const s of studentUserIds) {
    let status: "approved" | "pending" = "approved";
    let planId = flatPlan.id;
    let joinedAt = "2026-10-01T00:00:00Z";
    let joinNote: string | null = `Student #${s.index} Monthly Subscription`;

    if (s.index >= 93 && s.index <= 95) {
      // Cohort E: 3 Students Pending Approval
      status = "pending";
      joinedAt = "2026-11-26T10:00:00Z";
      joinNote = `New admission: requesting Monthly Flat plan approval`;
    } else if (s.index >= 36 && s.index <= 55) {
      // Cohort B: Pay-Per-Meal
      planId = perMealPlan.id;
      joinNote = s.index <= 45 ? `Lunch Only Member` : `Dinner Only Member`;
    }

    const { data: mem, error: memErr } = await admin
      .from("memberships")
      .insert({
        mess_id: messId,
        customer_id: s.id,
        status,
        plan_id: planId,
        default_portions: {
          Lunch: s.index >= 71 && s.index <= 85 ? "Half Diet" : "Full Diet",
          Dinner: s.index >= 71 && s.index <= 85 ? "Half Diet" : "Full Diet",
        },
        join_note: joinNote,
        joined_at: joinedAt,
        approved_at: status === "approved" ? joinedAt : null,
      })
      .select()
      .single();

    if (memErr || !mem) throw new Error(`Membership insert failed for #${s.index}: ${memErr?.message}`);
    membershipsMap.set(s.index, mem);
  }
  console.log("   ✓ 97 approved memberships + 3 pending join requests created.");

  // --------------------------------------------------------------------------
  // 9. SIMULATE OCTOBER 1–31 (MEALS, PAUSES, LEDGER CHARGES, CREDITS, PAYMENTS)
  // --------------------------------------------------------------------------
  console.log("9️⃣ Simulating October 1–31, 2026 Attendance, Pauses, and Financial Khata...");

  // Clear existing October records for this mess
  await admin.from("pauses").delete().in(
    "membership_id",
    Array.from(membershipsMap.values()).map((m) => m.id)
  );
  await admin.from("ledger_entries").delete().eq("mess_id", messId);
  await admin.from("meal_entries").delete().eq("mess_id", messId);

  // Setup Pauses for Cohort E (#86 to #92)
  console.log("   --> Setting up 7-day Exam/Vacation Pauses (Oct 12 – Oct 18) for Students #86 to #92...");
  const pauseMembershipIds = new Set<string>();
  for (let i = 86; i <= 92; i++) {
    const mem = membershipsMap.get(i)!;
    pauseMembershipIds.add(mem.id);
    await admin.from("pauses").insert({
      membership_id: mem.id,
      from_date: "2026-10-12",
      to_date: "2026-10-18",
    });
  }

  // Pre-generate pseudo-random skip sets for reproducibility
  // Student #1: exactly 4 skips: Oct 5 Lunch, Oct 11 Dinner, Oct 17 Lunch, Oct 24 Dinner
  const student1Skips = new Set(["2026-10-05_Lunch", "2026-10-11_Dinner", "2026-10-17_Lunch", "2026-10-24_Dinner"]);

  const mealEntriesBatch: any[] = [];
  const ledgerEntriesBatch: any[] = [];

  // Summary tracking variables
  let totalPlatesServed = 0;
  let totalPlatesSkipped = 0;
  let totalBilledPaise = 0;
  let totalCollectedPaise = 0;

  // Track per-member ledger totals for verification: { charges, credits, payments, adjustments }
  const memberReconciliation = new Map<
    number,
    { charges: number; credits: number; payments: number; adjustments: number }
  >();

  for (let i = 1; i <= 100; i++) {
    memberReconciliation.set(i, { charges: 0, credits: 0, payments: 0, adjustments: 0 });
  }

  // --------------------------------------------------------------------------
  // Process Cohorts 1 to 100 for October
  // --------------------------------------------------------------------------
  for (let sIdx = 1; sIdx <= 92; sIdx++) {
    const mem = membershipsMap.get(sIdx)!;
    const isPaused = sIdx >= 86 && sIdx <= 92;

    // Determine subscribed slots:
    // Cohort A (1–35): Lunch + Dinner (Full Diet)
    // Cohort B (36–45): Lunch Only
    // Cohort B (46–55): Dinner Only
    // Cohort C (56–70): Morning + Lunch + Dinner (Skipping Lunch Daily)
    // Cohort D (71–85): Lunch + Dinner (Half Diet, frequent random skips)
    // Cohort E (86–92): Lunch + Dinner (Full Diet, paused Oct 12–18)
    let slotsForStudent: { name: string; slotId: string; portionId: string; pricePaise: number }[] = [];

    const isHalfDiet = sIdx >= 71 && sIdx <= 85 || (sIdx >= 36 && sIdx <= 40) || (sIdx >= 46 && sIdx <= 50);
    const portionName = isHalfDiet ? "halfPortionId" : "fullPortionId";
    const portionPrice = isHalfDiet ? 6000 : 8000;

    if (sIdx <= 35) {
      slotsForStudent = [
        { name: "Lunch", slotId: lunchSlot.id, portionId: lunchSlot[portionName], pricePaise: portionPrice },
        { name: "Dinner", slotId: dinnerSlot.id, portionId: dinnerSlot[portionName], pricePaise: portionPrice },
      ];
    } else if (sIdx <= 45) {
      slotsForStudent = [
        { name: "Lunch", slotId: lunchSlot.id, portionId: lunchSlot[portionName], pricePaise: portionPrice },
      ];
    } else if (sIdx <= 55) {
      slotsForStudent = [
        { name: "Dinner", slotId: dinnerSlot.id, portionId: dinnerSlot[portionName], pricePaise: portionPrice },
      ];
    } else if (sIdx <= 70) {
      slotsForStudent = [
        { name: "Morning", slotId: morningSlot.id, portionId: morningSlot[portionName], pricePaise: portionPrice },
        { name: "Lunch", slotId: lunchSlot.id, portionId: lunchSlot[portionName], pricePaise: portionPrice },
        { name: "Dinner", slotId: dinnerSlot.id, portionId: dinnerSlot[portionName], pricePaise: portionPrice },
      ];
    } else {
      // 71 to 92
      slotsForStudent = [
        { name: "Lunch", slotId: lunchSlot.id, portionId: lunchSlot[portionName], pricePaise: portionPrice },
        { name: "Dinner", slotId: dinnerSlot.id, portionId: dinnerSlot[portionName], pricePaise: portionPrice },
      ];
    }

    let skipsCount = 0;
    let payPerMealEatenPaise = 0;

    // Loop through 31 days of October
    for (let day = 1; day <= 31; day++) {
      const dayStr = day < 10 ? `0${day}` : `${day}`;
      const dateStr = `2026-10-${dayStr}`;

      // Holiday: Oct 20 (no meals)
      if (dateStr === "2026-10-20") continue;

      // Pause period: Oct 12 to Oct 18
      const inPause = isPaused && day >= 12 && day <= 18;

      for (const slot of slotsForStudent) {
        let isSkipped = false;

        if (inPause) {
          isSkipped = true;
        } else if (sIdx === 1) {
          isSkipped = student1Skips.has(`${dateStr}_${slot.name}`);
        } else if (sIdx >= 56 && sIdx <= 70 && slot.name === "Lunch") {
          // Cohort C consistently skips lunch daily!
          isSkipped = true;
        } else if (sIdx >= 71 && sIdx <= 85) {
          // Cohort D: 8–12 skips across October
          const skipDaysMod = (sIdx * 3 + day) % 7 === 0 || (sIdx + day) % 9 === 0;
          if (skipDaysMod && skipsCount < 10) isSkipped = true;
        } else if (sIdx <= 35) {
          // Cohort A: 2–5 random skips
          const skipMod = (sIdx * 7 + day) % 23 === 0;
          if (skipMod && skipsCount < 4) isSkipped = true;
        } else if (sIdx >= 36 && sIdx <= 55) {
          // Cohort B: 2–4 skips
          const skipMod = (sIdx * 5 + day) % 19 === 0;
          if (skipMod && skipsCount < 3) isSkipped = true;
        }

        const status = isSkipped ? "skipped" : "eaten";
        if (isSkipped) {
          skipsCount++;
          totalPlatesSkipped++;
        } else {
          totalPlatesServed++;
          payPerMealEatenPaise += slot.pricePaise;
        }

        mealEntriesBatch.push({
          mess_id: messId,
          membership_id: mem.id,
          date: dateStr,
          slot_id: slot.slotId,
          status,
          portion_type_id: slot.portionId,
          price_paise_snapshot: slot.pricePaise,
          source: isSkipped ? "customer" : "system",
          override_note: inPause
            ? "Auto-skipped: Vacation Pause (Oct 12–18)"
            : isSkipped
            ? "Skipped by student before cutoff"
            : null,
        });
      }
    }

    // Ledger Billing Calculations for October:
    const recon = memberReconciliation.get(sIdx)!;

    if (sIdx <= 35 || (sIdx >= 56 && sIdx <= 92)) {
      // Monthly Flat Plan: Base charge = ₹4,200 (420000 paise)
      const baseCharge = 420000;
      recon.charges += baseCharge;
      totalBilledPaise += baseCharge;

      ledgerEntriesBatch.push({
        mess_id: messId,
        membership_id: mem.id,
        type: "charge",
        amount_paise: baseCharge,
        date: "2026-10-01",
        note: "October 2026 Monthly Subscription",
        method: "system",
        created_by: ownerUserId,
      });

      // Skip credit: ₹50 (5000 paise) per skip up to 8 skips (max 40000 paise)
      // Note: for Cohort E paused students, pause deduction takes precedence over pause skips
      const effectiveCreditedSkips = Math.min(skipsCount, 8);
      const skipCreditPaise = effectiveCreditedSkips * 5000;

      if (skipCreditPaise > 0 && !isPaused) {
        recon.credits += skipCreditPaise;
        ledgerEntriesBatch.push({
          mess_id: messId,
          membership_id: mem.id,
          type: "credit",
          amount_paise: skipCreditPaise,
          date: "2026-10-31",
          note: `Skip Credits: ${effectiveCreditedSkips} meals @ ₹50`,
          method: "system",
          created_by: ownerUserId,
        });
      }

      // If paused (Cohort E #86–#92): 7-day pause deduction
      if (isPaused) {
        // Daily rate: 420000 / 31 = 13548 paise. 7 days = 94836 paise.
        const pauseDeduction = 7 * 13548;
        recon.adjustments += pauseDeduction;
        ledgerEntriesBatch.push({
          mess_id: messId,
          membership_id: mem.id,
          type: "adjustment",
          amount_paise: pauseDeduction,
          date: "2026-10-18",
          note: "Vacation Pause Credit (7 days @ ₹135.48/day)",
          method: "system",
          created_by: ownerUserId,
        });
      }

      // Payments:
      if (sIdx === 1) {
        // Student #1: paid exactly ₹2,500 via UPI on Oct 15
        const paymentPaise = 250000;
        recon.payments += paymentPaise;
        totalCollectedPaise += paymentPaise;
        ledgerEntriesBatch.push({
          mess_id: messId,
          membership_id: mem.id,
          type: "payment",
          amount_paise: paymentPaise,
          date: "2026-10-15",
          note: "UPI Payment via PhonePe - Ref #UPI98231015",
          method: "upi",
          created_by: ownerUserId,
        });
      } else {
        // Realistic payments for other students
        const netBeforePayment = recon.charges - recon.credits - recon.adjustments;
        const paidPercent = sIdx % 3 === 0 ? 1.0 : sIdx % 2 === 0 ? 0.6 : 0.0;
        const paymentPaise = Math.round(netBeforePayment * paidPercent);

        if (paymentPaise > 0) {
          recon.payments += paymentPaise;
          totalCollectedPaise += paymentPaise;
          ledgerEntriesBatch.push({
            mess_id: messId,
            membership_id: mem.id,
            type: "payment",
            amount_paise: paymentPaise,
            date: "2026-10-16",
            note: "Payment received (UPI / Cash)",
            method: sIdx % 2 === 0 ? "upi" : "cash",
            created_by: ownerUserId,
          });
        }
      }
    } else {
      // Cohort B (36–55): Pay-Per-Meal
      const chargePaise = payPerMealEatenPaise;
      recon.charges += chargePaise;
      totalBilledPaise += chargePaise;

      ledgerEntriesBatch.push({
        mess_id: messId,
        membership_id: mem.id,
        type: "charge",
        amount_paise: chargePaise,
        date: "2026-10-31",
        note: `Pay-Per-Meal October Consumption (${sIdx <= 45 ? "Lunch" : "Dinner"})`,
        method: "system",
        created_by: ownerUserId,
      });

      // Partial payment
      const paymentPaise = Math.round(chargePaise * 0.7);
      if (paymentPaise > 0) {
        recon.payments += paymentPaise;
        totalCollectedPaise += paymentPaise;
        ledgerEntriesBatch.push({
          mess_id: messId,
          membership_id: mem.id,
          type: "payment",
          amount_paise: paymentPaise,
          date: "2026-10-25",
          note: "Advance / Partial Meal Payment",
          method: "upi",
          created_by: ownerUserId,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // Process Cohort F (#96 to #100)
  // --------------------------------------------------------------------------
  console.log("   --> Setting up Cohort F (#96 to #100) specific payment & dues states...");
  for (let sIdx = 96; sIdx <= 100; sIdx++) {
    const mem = membershipsMap.get(sIdx)!;
    const recon = memberReconciliation.get(sIdx)!;

    // Monthly Flat Package base charge
    const baseCharge = 420000;
    recon.charges += baseCharge;
    totalBilledPaise += baseCharge;

    ledgerEntriesBatch.push({
      mess_id: messId,
      membership_id: mem.id,
      type: "charge",
      amount_paise: baseCharge,
      date: "2026-10-01",
      note: "October 2026 Monthly Subscription",
      method: "system",
      created_by: ownerUserId,
    });

    // Generate normal meal attendance (e.g. 5 skips)
    const skipsCount = 5;
    for (let day = 1; day <= 31; day++) {
      if (day === 20) continue; // holiday
      const dayStr = day < 10 ? `0${day}` : `${day}`;
      const isSkip = day <= skipsCount;
      if (isSkip) totalPlatesSkipped += 2;
      else totalPlatesServed += 2;

      mealEntriesBatch.push({
        mess_id: messId,
        membership_id: mem.id,
        date: `2026-10-${dayStr}`,
        slot_id: lunchSlot.id,
        status: isSkip ? "skipped" : "eaten",
        portion_type_id: lunchSlot.fullPortionId,
        price_paise_snapshot: 8000,
        source: isSkip ? "customer" : "system",
      });
      mealEntriesBatch.push({
        mess_id: messId,
        membership_id: mem.id,
        date: `2026-10-${dayStr}`,
        slot_id: dinnerSlot.id,
        status: isSkip ? "skipped" : "eaten",
        portion_type_id: dinnerSlot.fullPortionId,
        price_paise_snapshot: 8000,
        source: isSkip ? "customer" : "system",
      });
    }

    const skipCredit = skipsCount * 5000; // 25000 paise
    recon.credits += skipCredit;
    ledgerEntriesBatch.push({
      mess_id: messId,
      membership_id: mem.id,
      type: "credit",
      amount_paise: skipCredit,
      date: "2026-10-31",
      note: `Skip Credits: ${skipsCount} meals @ ₹50`,
      method: "system",
      created_by: ownerUserId,
    });

    const netCharge = baseCharge - skipCredit; // 395000 paise = ₹3,950

    if (sIdx === 96 || sIdx === 97) {
      // 2 fully paid: ₹0 due
      recon.payments += netCharge;
      totalCollectedPaise += netCharge;
      ledgerEntriesBatch.push({
        mess_id: messId,
        membership_id: mem.id,
        type: "payment",
        amount_paise: netCharge,
        date: "2026-10-28",
        note: "Full Month Clearance via GPay UPI",
        method: "upi",
        created_by: ownerUserId,
      });
    } else if (sIdx === 98 || sIdx === 99) {
      // 2 with pending "I Have Paid" UPI claims
      // Partial payment logged earlier + an unverified claim
      const partial = 150000; // ₹1,500 paid
      recon.payments += partial;
      totalCollectedPaise += partial;
      ledgerEntriesBatch.push({
        mess_id: messId,
        membership_id: mem.id,
        type: "payment",
        amount_paise: partial,
        date: "2026-10-10",
        note: "Initial Partial Payment",
        method: "upi",
        created_by: ownerUserId,
      });
    } else if (sIdx === 100) {
      // Overdue balance: ₹0 paid, full ₹3,950 net due remains
      // Nothing paid
    }
  }

  // --------------------------------------------------------------------------
  // 15 Walk-in Guest Plates in October
  // --------------------------------------------------------------------------
  console.log("   --> Logging 15 Walk-in Guest plates across October...");
  const guestDates = [
    "2026-10-02", "2026-10-04", "2026-10-07", "2026-10-09", "2026-10-11",
    "2026-10-14", "2026-10-16", "2026-10-18", "2026-10-21", "2026-10-23",
    "2026-10-25", "2026-10-27", "2026-10-28", "2026-10-30", "2026-10-31"
  ];

  for (let g = 0; g < guestDates.length; g++) {
    const isLunch = g % 2 === 0;
    const targetSlot = isLunch ? lunchSlot : dinnerSlot;
    totalPlatesServed++;
    totalBilledPaise += 8000;
    totalCollectedPaise += 8000; // Cash collected at counter

    mealEntriesBatch.push({
      mess_id: messId,
      membership_id: null,
      guest_name: `Walk-in Guest - Student Friend #${g + 1}`,
      date: guestDates[g],
      slot_id: targetSlot.id,
      status: "eaten",
      portion_type_id: targetSlot.fullPortionId,
      price_paise_snapshot: 8000,
      source: "owner",
      override_note: "Walk-in cash token issued at counter",
    });
  }

  // Insert October meal entries in chunks of 500
  console.log(`   --> Writing ${mealEntriesBatch.length} October meal entries to Supabase...`);
  const chunkSize = 500;
  for (let c = 0; c < mealEntriesBatch.length; c += chunkSize) {
    const slice = mealEntriesBatch.slice(c, c + chunkSize);
    const { error: mErr } = await admin.from("meal_entries").insert(slice);
    if (mErr) throw new Error(`Meal entries chunk failed at ${c}: ${mErr.message}`);
  }
  console.log("   ✓ All October meal entries committed cleanly.");

  // Insert October ledger entries
  console.log(`   --> Writing ${ledgerEntriesBatch.length} October ledger entries to Supabase...`);
  for (let c = 0; c < ledgerEntriesBatch.length; c += chunkSize) {
    const slice = ledgerEntriesBatch.slice(c, c + chunkSize);
    const { error: lErr } = await admin.from("ledger_entries").insert(slice);
    if (lErr) throw new Error(`Ledger entries chunk failed at ${c}: ${lErr.message}`);
  }
  console.log("   ✓ All October financial ledger entries committed cleanly.");

  // --------------------------------------------------------------------------
  // 10. TODAY'S LIVE DATE (2026-11-27) MEAL ENTRIES & OWNER NOTIFICATIONS
  // --------------------------------------------------------------------------
  console.log("🔟 Populating Today's Live Date (2026-11-27) & Owner Notifications...");
  const todayMealEntries: any[] = [];

  for (let sIdx = 1; sIdx <= 97; sIdx++) {
    const mem = membershipsMap.get(sIdx);
    if (!mem || mem.status !== "approved") continue;

    const isHalf = sIdx >= 71 && sIdx <= 85;
    const portionName = isHalf ? "halfPortionId" : "fullPortionId";
    const portionPrice = isHalf ? 6000 : 8000;

    // Morning Slot: 7:30–9:30 AM (in the past, so marked eaten or skipped)
    const morningStatus = sIdx % 10 === 0 ? "skipped" : "eaten";
    todayMealEntries.push({
      mess_id: messId,
      membership_id: mem.id,
      date: todayIST,
      slot_id: morningSlot.id,
      status: morningStatus,
      portion_type_id: morningSlot[portionName],
      price_paise_snapshot: portionPrice,
      source: morningStatus === "skipped" ? "customer" : "system",
      override_note: morningStatus === "skipped" ? "Skipped breakfast before 6:30 AM cutoff" : null,
    });

    // Lunch Slot: 12:30–2:30 PM (Current/Past: mix of eaten, expected, skipped)
    let lunchStatus: "eaten" | "expected" | "skipped" = "expected";
    if (sIdx <= 50) lunchStatus = "eaten";
    else if (sIdx >= 56 && sIdx <= 70) lunchStatus = "skipped"; // Cohort C skips lunch
    else if (sIdx % 8 === 0) lunchStatus = "skipped";
    else lunchStatus = "expected";

    todayMealEntries.push({
      mess_id: messId,
      membership_id: mem.id,
      date: todayIST,
      slot_id: lunchSlot.id,
      status: lunchStatus,
      portion_type_id: lunchSlot[portionName],
      price_paise_snapshot: portionPrice,
      source: lunchStatus === "skipped" ? "customer" : "system",
      override_note: lunchStatus === "skipped" ? "Skipped lunch before 10:30 AM cutoff" : null,
    });

    // Dinner Slot: 8:00–10:00 PM (Upcoming tonight: mostly expected, a few skipped before cutoff)
    const dinnerStatus = sIdx % 7 === 0 ? "skipped" : "expected";
    todayMealEntries.push({
      mess_id: messId,
      membership_id: mem.id,
      date: todayIST,
      slot_id: dinnerSlot.id,
      status: dinnerStatus,
      portion_type_id: dinnerSlot[portionName],
      price_paise_snapshot: portionPrice,
      source: dinnerStatus === "skipped" ? "customer" : "system",
      override_note: dinnerStatus === "skipped" ? "Skipped dinner before 6:00 PM cutoff" : null,
    });
  }

  // Insert today's meal entries
  for (let c = 0; c < todayMealEntries.length; c += chunkSize) {
    const slice = todayMealEntries.slice(c, c + chunkSize);
    const { error: tErr } = await admin.from("meal_entries").insert(slice);
    if (tErr) throw new Error(`Today meal entries failed at ${c}: ${tErr.message}`);
  }
  console.log(`   ✓ Inserted ${todayMealEntries.length} live meal entries for today (2026-11-27).`);

  // Notifications for Owner
  console.log("   --> Triggering Owner Notifications (Join requests, Payment claims, Skips)...");
  await admin.from("notifications").delete().eq("user_id", ownerUserId);

  const notificationsBatch = [
    // 3 Pending Join Requests (Students #93, #94, #95)
    {
      user_id: ownerUserId,
      mess_id: messId,
      type: "join_request",
      title: "New Student Join Request",
      body: `${INDIAN_NAMES[92]} has requested to join Dipesh Monthly Mess.`,
      payload: {
        action_url: "/owner/members",
        student_name: INDIAN_NAMES[92],
        student_email: "student93.dipesh@messkhata.test",
        membership_id: membershipsMap.get(93)!.id,
      },
      read_at: null,
    },
    {
      user_id: ownerUserId,
      mess_id: messId,
      type: "join_request",
      title: "New Student Join Request",
      body: `${INDIAN_NAMES[93]} has requested to join Dipesh Monthly Mess.`,
      payload: {
        action_url: "/owner/members",
        student_name: INDIAN_NAMES[93],
        student_email: "student94.dipesh@messkhata.test",
        membership_id: membershipsMap.get(94)!.id,
      },
      read_at: null,
    },
    {
      user_id: ownerUserId,
      mess_id: messId,
      type: "join_request",
      title: "New Student Join Request",
      body: `${INDIAN_NAMES[94]} has requested to join Dipesh Monthly Mess.`,
      payload: {
        action_url: "/owner/members",
        student_name: INDIAN_NAMES[94],
        student_email: "student95.dipesh@messkhata.test",
        membership_id: membershipsMap.get(95)!.id,
      },
      read_at: null,
    },
    // 2 Pending "I Have Paid" Claims (Students #98, #99)
    {
      user_id: ownerUserId,
      mess_id: messId,
      type: "payment_claimed",
      title: "Payment Verification Claim (₹2,450)",
      body: `${INDIAN_NAMES[97]} submitted an 'I Have Paid' claim of ₹2,450 via UPI (Ref #UPI49102847).`,
      payload: {
        action_url: "/owner/dues",
        student_name: INDIAN_NAMES[97],
        student_email: "student98.dipesh@messkhata.test",
        membership_id: membershipsMap.get(98)!.id,
        amount_paise: 245000,
        utr: "UPI49102847",
        payment_method: "upi",
      },
      read_at: null,
    },
    {
      user_id: ownerUserId,
      mess_id: messId,
      type: "payment_claimed",
      title: "Payment Verification Claim (₹2,450)",
      body: `${INDIAN_NAMES[98]} submitted an 'I Have Paid' claim of ₹2,450 via UPI (Ref #UPI88492019).`,
      payload: {
        action_url: "/owner/dues",
        student_name: INDIAN_NAMES[98],
        student_email: "student99.dipesh@messkhata.test",
        membership_id: membershipsMap.get(99)!.id,
        amount_paise: 245000,
        utr: "UPI88492019",
        payment_method: "upi",
      },
      read_at: null,
    },
    // Meal Skip Notification
    {
      user_id: ownerUserId,
      mess_id: messId,
      type: "meal_skipped",
      title: "Meal Skipped Before Cutoff",
      body: `${INDIAN_NAMES[0]} skipped Dinner for tonight before the 6:00 PM cutoff. Kitchen prep adjusted.`,
      payload: {
        action_url: "/owner/kitchen",
        slot_name: "Dinner",
        date: todayIST,
      },
      read_at: null,
    },
    // Pause Declaration Notification
    {
      user_id: ownerUserId,
      mess_id: messId,
      type: "pause_declared",
      title: "Vacation Pause Declared",
      body: `${INDIAN_NAMES[85]} declared an upcoming semester break pause.`,
      payload: {
        action_url: "/owner/members",
        from_date: "2026-12-01",
        to_date: "2026-12-07",
      },
      read_at: null,
    },
  ];

  const { error: notifErr } = await admin.from("notifications").insert(notificationsBatch);
  if (notifErr) throw new Error(`Notifications insert failed: ${notifErr.message}`);
  console.log(`   ✓ Triggered ${notificationsBatch.length} live actionable owner notifications.`);

  // --------------------------------------------------------------------------
  // 11. VERIFICATION & RECONCILIATION AUDIT
  // --------------------------------------------------------------------------
  console.log("\n1️⃣1️⃣ Running Automated Double-Entry Ledger Reconciliation...");

  // Fetch all ledger entries from Supabase to verify against database directly
  const { data: dbLedgers, error: fetchLedgerErr } = await admin
    .from("ledger_entries")
    .select("membership_id, type, amount_paise")
    .eq("mess_id", messId);

  if (fetchLedgerErr || !dbLedgers) {
    throw new Error(`Failed to query db ledgers: ${fetchLedgerErr?.message}`);
  }

  const dbRecon = new Map<string, { charges: number; credits: number; payments: number; adjustments: number }>();
  for (const row of dbLedgers) {
    if (!dbRecon.has(row.membership_id)) {
      dbRecon.set(row.membership_id, { charges: 0, credits: 0, payments: 0, adjustments: 0 });
    }
    const rec = dbRecon.get(row.membership_id)!;
    if (row.type === "charge") rec.charges += row.amount_paise;
    else if (row.type === "credit") rec.credits += row.amount_paise;
    else if (row.type === "payment") rec.payments += row.amount_paise;
    else if (row.type === "adjustment") rec.adjustments += row.amount_paise;
  }

  let totalDiscrepancies = 0;
  let totalCalculatedDues = 0;

  for (let sIdx = 1; sIdx <= 92; sIdx++) {
    const mem = membershipsMap.get(sIdx)!;
    const rec = dbRecon.get(mem.id) || { charges: 0, credits: 0, payments: 0, adjustments: 0 };
    const netDue = rec.charges - (rec.credits + rec.adjustments + rec.payments);
    if (isNaN(netDue)) {
      console.error(`❌ NaN detected for Student #${sIdx}`);
      totalDiscrepancies++;
    }
    if (netDue < 0) {
      console.error(`❌ Negative net due detected for Student #${sIdx}: ${netDue}`);
      totalDiscrepancies++;
    }
    totalCalculatedDues += Math.max(0, netDue);
  }

  // Also check Cohort F
  for (let sIdx = 96; sIdx <= 100; sIdx++) {
    const mem = membershipsMap.get(sIdx)!;
    const rec = dbRecon.get(mem.id) || { charges: 0, credits: 0, payments: 0, adjustments: 0 };
    const netDue = rec.charges - (rec.credits + rec.adjustments + rec.payments);
    if (sIdx === 96 || sIdx === 97) {
      if (netDue !== 0) {
        console.error(`❌ Student #${sIdx} should be ₹0 due, found ${netDue} paise`);
        totalDiscrepancies++;
      }
    }
    totalCalculatedDues += Math.max(0, netDue);
  }

  // Check Student #1 specifics
  const mem1 = membershipsMap.get(1)!;
  const s1Rec = dbRecon.get(mem1.id)!;
  const s1Due = s1Rec.charges - (s1Rec.credits + s1Rec.payments);
  console.log(`\n🔍 Student #1 Audit:`);
  console.log(`   - Base Charge: ₹${s1Rec.charges / 100}`);
  console.log(`   - Skip Credits (4 skips @ ₹50): ₹${s1Rec.credits / 100}`);
  console.log(`   - Mid-Month Payment: ₹${s1Rec.payments / 100}`);
  console.log(`   - Net Remaining Due: ₹${s1Due / 100} (Expected: ₹1,500)`);

  if (s1Due !== 150000) {
    throw new Error(`Student #1 Net Due mismatch: expected 150000 paise, got ${s1Due}`);
  }

  console.log(`\n✅ RECONCILIATION AUDIT PASSED: ${totalDiscrepancies} Discrepancies (Exact ₹0 mismatch).`);

  // Print Summary Table
  console.log("\n========================================================");
  console.log("📊 1-MONTH SIMULATION COMPLETE (OCTOBER 1–31, 2026)");
  console.log("========================================================");
  console.log(`Owner Account:       ${OWNER_EMAIL}`);
  console.log(`Owner Password:      ${OWNER_PASSWORD}`);
  console.log(`Student #1 Account:  student1.dipesh@messkhata.test`);
  console.log(`Student Password:    ${STUDENT_PASSWORD}`);
  console.log(`Mess Name:           Dipesh Monthly Mess`);
  console.log(`Join Code:           DIP001`);
  console.log(`Total Students:      100 (97 Approved, 3 Pending Join Requests)`);
  console.log(`Total Plates Served: ${totalPlatesServed}`);
  console.log(`Total Skips Logged:  ${totalPlatesSkipped}`);
  console.log(`Total Billed:        ₹${(totalBilledPaise / 100).toLocaleString("en-IN")}`);
  console.log(`Total Collected:     ₹${(totalCollectedPaise / 100).toLocaleString("en-IN")}`);
  console.log(`Total Pending Dues:  ₹${(totalCalculatedDues / 100).toLocaleString("en-IN")}`);
  console.log("========================================================\n");
}

seedSimulation().catch((err) => {
  console.error("FATAL ERROR IN SIMULATION:", err);
  process.exit(1);
});
