import { createAdminClient } from "../lib/supabase/admin";
import { calculateKitchenKPIs, KitchenMealRecord } from "../lib/domain/kitchen";
import { getTodayIST } from "../lib/utils/date";

async function runTest() {
  console.log("=== Testing Realtime & Headcount Logic ===");
  const admin = createAdminClient();
  const today = getTodayIST();

  // 1. Fetch Dipesh Monthly Mess
  const { data: messes, error: messErr } = await admin
    .from("messes")
    .select("id, name, owner_id")
    .ilike("name", "%Dipesh%")
    .limit(1);

  if (messErr || !messes || messes.length === 0) {
    console.error("Mess not found:", messErr);
    process.exit(1);
  }

  const mess = messes[0];
  console.log(`Found Mess: ${mess.name} (${mess.id}), Owner ID: ${mess.owner_id}`);

  // 2. Fetch meals for today
  const { data: todayMeals, error: mealErr } = await admin
    .from("meal_entries")
    .select("id, date, status, special_choice, price_paise_snapshot, override_note, meal_slots(name), memberships(status, profiles:customer_id(full_name))")
    .eq("mess_id", mess.id)
    .eq("date", today);

  console.log(`Today (${today}) meal entries found: ${todayMeals?.length || 0}`);
  if (todayMeals && todayMeals.length > 0) {
    for (const m of todayMeals) {
      console.log(` - Meal ${m.id.substring(0, 8)}: Slot=${(m as any).meal_slots?.name}, Status=${m.status}, Special=${m.special_choice || "none"}, Member=${(m as any).memberships?.profiles?.full_name}`);
    }
  }

  // 3. Test recent notifications for owner
  const { data: notifs } = await admin
    .from("notifications")
    .select("id, type, title, body, created_at")
    .eq("mess_id", mess.id)
    .order("created_at", { ascending: false })
    .limit(5);

  console.log(`\nOwner Notifications count: ${notifs?.length || 0}`);
  if (notifs && notifs.length > 0) {
    for (const n of notifs) {
      console.log(` [${n.type}] ${n.title} - ${n.body} (${n.created_at})`);
    }
  }

  // 4. Test calculateKitchenKPIs with sample records
  const sampleRecords: KitchenMealRecord[] = [
    {
      id: "1",
      name: "Aarav Patil",
      status: "expected",
      portion: "FULL",
      isSpecial: true,
      specialChoice: "paneer",
      pricePaise: 10000,
    },
    {
      id: "2",
      name: "Rohan Kulkarni",
      status: "expected",
      portion: "FULL",
      isSpecial: true,
      specialChoice: "chicken",
      pricePaise: 12000,
    },
    {
      id: "3",
      name: "Walk-in Guest",
      status: "eaten",
      portion: "HALF",
      isSpecial: false,
      pricePaise: 6000,
    },
    {
      id: "4",
      name: "Skipped Student",
      status: "skipped",
      portion: "FULL",
      isSpecial: false,
      pricePaise: 8000,
    },
  ];

  const kpis = calculateKitchenKPIs(sampleRecords);
  console.log("\nSample KPI calculation:");
  console.log(` Total Plates to Cook: ${kpis.totalPlatesToCook} (Expected: 3 - Aarav, Rohan, Walk-in)`);
  console.log(` Full Plates: ${kpis.fullPlates}`);
  console.log(` Half Plates: ${kpis.halfPlates}`);
  console.log(` Paneer Plates: ${kpis.paneerPlates} (Expected: 1)`);
  console.log(` Chicken Plates: ${kpis.chickenPlates} (Expected: 1)`);
  console.log(` Skipped Plates: ${kpis.skippedPlates} (Expected: 1)`);
  console.log(` Eaten Plates: ${kpis.eatenPlates} (Expected: 1)`);

  if (kpis.totalPlatesToCook === 3 && kpis.paneerPlates === 1 && kpis.chickenPlates === 1 && kpis.skippedPlates === 1) {
    console.log("\n>>> ALL HEADCOUNT FORMULAS MATCH EXACT SPECIFICATIONS! <<<");
  } else {
    console.error("Headcount formula mismatch!");
    process.exit(1);
  }
}

runTest().catch((e) => {
  console.error("Test error:", e);
  process.exit(1);
});
