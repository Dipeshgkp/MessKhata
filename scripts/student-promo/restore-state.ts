import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

const envPath = path.resolve(process.cwd(), ".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const urlMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/);
const keyMatch = envContent.match(/SUPABASE_SERVICE_ROLE_KEY=(.*)/);

const supabaseUrl = urlMatch ? urlMatch[1].trim() : "";
const serviceRoleKey = keyMatch ? keyMatch[1].trim() : "";

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function run() {
  const { data: usersData } = await supabase.auth.admin.listUsers();
  const studentUser = usersData.users.find(u => u.email === "student1.dipesh@messkhata.test");
  if (!studentUser) throw new Error("Student 1 user not found!");

  console.log("Found Student 1 ID:", studentUser.id);

  const { data: member } = await supabase
    .from("memberships")
    .select("id, mess_id")
    .eq("customer_id", studentUser.id)
    .single();

  if (!member) throw new Error("Membership not found!");

  const today = "2026-11-28";
  const { data: meals } = await supabase
    .from("meal_entries")
    .select("*")
    .eq("membership_id", member.id)
    .eq("date", today);

  console.log("Found today meals for member:", meals?.map(m => ({ slot: m.slot_id, skipped: m.is_skipped, special: m.special_choice, rate: m.rate_paise / 100 })));

  // Ensure Dinner entry has special_choice = 'chicken', rate_paise = 12000, is_skipped = false
  const dinner = meals?.find((m) => m.slot_id === "dinner");
  if (dinner) {
    if (dinner.special_choice !== "chicken" || dinner.is_skipped) {
      await supabase
        .from("meal_entries")
        .update({
          special_choice: "chicken",
          rate_paise: 12000,
          is_skipped: false,
          portion: "special",
        })
        .eq("id", dinner.id);
      console.log("Restored dinner slot to Chicken Special (₹120, not skipped).");
    } else {
      console.log("Dinner slot is already in correct state: Chicken Special (₹120, not skipped).");
    }
  }

  // Ensure Lunch entry is skipped (₹0)
  const lunch = meals?.find((m) => m.slot_id === "lunch");
  if (lunch && !lunch.is_skipped) {
    await supabase
      .from("meal_entries")
      .update({
        is_skipped: true,
        rate_paise: 0,
      })
      .eq("id", lunch.id);
    console.log("Restored lunch slot to skipped (₹0).");
  } else {
    console.log("Lunch slot is already skipped (₹0).");
  }

  console.log("Student meal state verified and restored!");
}

run().catch(console.error);
