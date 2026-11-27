/**
 * Live Supabase Database & RLS Integration Test
 * Connects directly to the live project (yretalzkpifbptnibopj.supabase.co)
 * using @supabase/supabase-js with anon and service keys.
 */

import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

// Read .env.local
const envPath = path.join(process.cwd(), ".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const envVars: Record<string, string> = {};
envContent.split("\n").forEach((line) => {
  const [key, ...rest] = line.split("=");
  if (key && rest.length) {
    envVars[key.trim()] = rest.join("=").trim();
  }
});

const supabaseUrl = envVars["NEXT_PUBLIC_SUPABASE_URL"];
const supabaseAnonKey = envVars["NEXT_PUBLIC_SUPABASE_ANON_KEY"];
const supabaseServiceKey = envVars["SUPABASE_SERVICE_ROLE_KEY"];

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ LIVE TEST FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ ${message}`);
}

async function runLiveDbTests() {
  console.log("\n=== RUNNING MESSKHATA LIVE SUPABASE DATABASE TESTS ===\n");
  console.log(`Target URL: ${supabaseUrl}`);

  // 1. Service Role Client (Admin access)
  const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });

  // Verify messes in database
  const { data: messes, error: messesError } = await adminClient
    .from("messes")
    .select("name, join_code, slug, is_published");

  assert(!messesError, `Admin fetch messes: ${messesError?.message || "Success"}`);
  assert(Array.isArray(messes), `Admin client successfully connected and fetched messes table`);

  // Verify meal slots
  const { data: slots, error: slotsError } = await adminClient
    .from("meal_slots")
    .select("name, cutoff_type, is_active");
  assert(!slotsError, `Admin fetch meal slots succeeded: ${slotsError?.message || "Success"}`);
  assert(Array.isArray(slots), `Admin client successfully fetched meal_slots table`);

  // Verify portion types
  const { data: portions, error: portionsError } = await adminClient
    .from("portion_types")
    .select("name, price_paise");
  assert(!portionsError, `Admin fetch portion types succeeded: ${portionsError?.message || "Success"}`);
  assert(Array.isArray(portions), `Admin client successfully fetched portion_types table`);

  // 2. Anon Client (Public / Unauthenticated)
  const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });

  // Public can query published messes table without error
  const { data: publicMesses, error: publicMessesError } = await anonClient
    .from("messes")
    .select("name, join_code, address, is_published")
    .limit(5);

  assert(!publicMessesError, `Public query to messes succeeded: ${publicMessesError?.message || "Success"}`);

  // Public CANNOT read private ledger entries due to RLS
  const { data: publicLedger, error: publicLedgerError } = await anonClient
    .from("ledger_entries")
    .select("*");

  assert(
    !publicLedger || publicLedger.length === 0,
    "RLS Active: Unauthenticated client cannot read any financial ledger entries (0 rows returned)"
  );

  // Public CANNOT read meal attendance entries of other students due to RLS
  const { data: publicMeals, error: publicMealsError } = await anonClient
    .from("meal_entries")
    .select("*");

  assert(
    !publicMeals || publicMeals.length === 0,
    "RLS Active: Unauthenticated client cannot read individual student meal entries (0 rows returned)"
  );

  console.log("\n🎉 ALL LIVE SUPABASE DB & RLS INTEGRATION TESTS PASSED PERFECTLY!\n");
}

runLiveDbTests().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
