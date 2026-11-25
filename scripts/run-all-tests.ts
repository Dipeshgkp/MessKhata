/**
 * MessKhata Master Test Runner
 * Executes all domain unit tests and live Supabase RLS integration tests.
 */

import { execSync } from "child_process";

const testFiles = [
  "scripts/test-schedule.ts",
  "scripts/test-attendance.ts",
  "scripts/test-kitchen.ts",
  "scripts/test-billing.ts",
  "scripts/test-security.ts",
  "scripts/verify-schema.ts",
  "scripts/test-live-db.ts",
];

console.log("=================================================");
console.log("🚀 MESSKHATA FULL TEST SUITE & RLS VERIFICATION");
console.log("=================================================");

for (const testFile of testFiles) {
  console.log(`\n▶ Running ${testFile}...`);
  try {
    execSync(`npx tsx "${testFile}"`, { stdio: "inherit" });
  } catch (error) {
    console.error(`\n❌ Test failed in ${testFile}`);
    process.exit(1);
  }
}

console.log("\n=================================================");
console.log("🎉 ALL TESTS PASSED ACROSS DOMAIN & LIVE SUPABASE!");
console.log("=================================================\n");
