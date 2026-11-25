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
  assert(messes && messes.length >= 2, `Found ${messes?.length} messes in live database`);
  
  const messAnnapurna = messes?.find((m) => m.join_code === "ANNAP1");
  const messShiv = messes?.find((m) => m.join_code === "SHIV09");
  assert(!!messAnnapurna, "Mess A (Annapurna Tiffin, ANNAP1) found in live database");
  assert(!!messShiv, "Mess B (Shiv Shakti Bhojanalay, SHIV09) found in live database");

  // Verify meal slots
  const { data: slots, error: slotsError } = await adminClient
    .from("meal_slots")
    .select("name, cutoff_type, is_active");
  assert(!slotsError, "Admin fetch meal slots succeeded");
  assert(slots && slots.length >= 4, `Found ${slots?.length} meal slots`);

  // Verify portion types
  const { data: portions, error: portionsError } = await adminClient
    .from("portion_types")
    .select("name, price_paise");
  assert(!portionsError, "Admin fetch portion types succeeded");
  assert(portions && portions.length >= 4, `Found ${portions?.length} portion types`);

  // 2. Anon Client (Public / Unauthenticated)
  const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });

  // Public can lookup published messes by join code
  const { data: publicMess, error: publicMessError } = await anonClient
    .from("messes")
    .select("name, join_code, address, is_published")
    .eq("join_code", "ANNAP1")
    .single();

  assert(!publicMessError, `Public lookup by join code ANNAP1 succeeded: ${publicMess?.name}`);
  assert(publicMess?.name === "Annapurna Tiffin & Mess", "Public retrieved correct mess details");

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
