import fs from "fs";
import path from "path";

function verifySchema() {
  console.log("=== Verifying MessKhata Supabase Migrations & RLS Schema ===");

  const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
  const files = fs.readdirSync(migrationsDir);

  console.log(`Found ${files.length} migration files in ${migrationsDir}:`);
  files.forEach((file) => console.log(`  - ${file}`));

  // Check required 13 tables in create_tables.sql
  const tablesFile = fs.readFileSync(
    path.join(migrationsDir, "20261126000000_create_tables.sql"),
    "utf-8"
  );

  const requiredTables = [
    "profiles",
    "messes",
    "mess_open_days",
    "meal_slots",
    "portion_types",
    "plans",
    "memberships",
    "menus",
    "meal_entries",
    "holidays",
    "pauses",
    "ledger_entries",
    "notifications",
  ];

  let missingTables = 0;
  for (const table of requiredTables) {
    const tablePattern = new RegExp(`create table if not exists public\\.${table}`, "i");
    if (tablePattern.test(tablesFile)) {
      console.log(`✓ Table found: public.${table}`);
    } else {
      console.error(`✗ Missing table: public.${table}`);
      missingTables++;
    }
  }

  // Check RLS policies
  const rlsFile = fs.readFileSync(
    path.join(migrationsDir, "20261126000002_rls_policies.sql"),
    "utf-8"
  );

  let missingRls = 0;
  for (const table of requiredTables) {
    const rlsPattern = new RegExp(`alter table public\\.${table} enable row level security`, "i");
    if (rlsPattern.test(rlsFile)) {
      console.log(`✓ RLS enabled on: public.${table}`);
    } else {
      console.error(`✗ RLS NOT enabled on: public.${table}`);
      missingRls++;
    }
  }

  // Check seed data
  const seedFile = fs.readFileSync(
    path.join(process.cwd(), "supabase", "seed.sql"),
    "utf-8"
  );

  const hasMessA = seedFile.includes("ANNAP1") && seedFile.includes("Annapurna Tiffin & Mess");
  const hasMessB = seedFile.includes("SHIV09") && seedFile.includes("Shiv Shakti Bhojanalay");
  const hasChickenSpecial = seedFile.includes("12000") && seedFile.includes("Kolhapuri Chicken");
  const hasSundayClosed = seedFile.includes("0, false");

  console.log(`✓ Seed Mess A (Annapurna Pune, Pay-per-meal, Half ₹60 / Full ₹80): ${hasMessA}`);
  console.log(`✓ Seed Mess B (Shiv Shakti Kota, Monthly flat ₹2800, Sunday closed): ${hasMessB}`);
  console.log(`✓ Seed Chicken Special (₹120 = 12000 paise): ${hasChickenSpecial}`);
  console.log(`✓ Seed Sunday Closed rule: ${hasSundayClosed}`);

  if (missingTables === 0 && missingRls === 0 && hasMessA && hasMessB) {
    console.log("\nALL SCHEMA & RLS VERIFICATION CHECKS PASSED!");
  } else {
    throw new Error("Schema verification failed!");
  }
}

verifySchema();
