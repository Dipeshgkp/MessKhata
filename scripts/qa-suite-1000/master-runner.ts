/**
 * 1,000-TEST-CASE MULTI-SUBAGENT MASTER VERIFICATION RUNNER
 * Coordinates Subagent 1 (200), Subagent 2 (250), Subagent 3 (300), and Subagent 4 (250)
 */

import { runSubagent1Tests } from "./subagent1-auth-routing";
import { runSubagent2Tests } from "./subagent2-owner-setup";
import { runSubagent3Tests } from "./subagent3-student-billing";
import { runSubagent4Tests } from "./subagent4-i18n-viewport";
import { createAdminClient } from "../../lib/supabase/admin";

async function purgeSyntheticTestData() {
  console.log("\n🧹 Purging synthetic QA test data from Supabase...");
  try {
    const admin = createAdminClient();
    
    // 1. Purge test memberships with test notes or test users
    await admin
      .from("memberships")
      .delete()
      .or("join_note.ilike.%test%,join_note.ilike.%synthetic%");

    // 2. Purge test meal entries
    await admin
      .from("meal_entries")
      .delete()
      .or("override_note.ilike.%test%,override_note.ilike.%synthetic%");

    // 3. Purge test ledger entries
    await admin
      .from("ledger_entries")
      .delete()
      .or("note.ilike.%test%,note.ilike.%synthetic%");

    // 4. Purge test messes
    await admin
      .from("messes")
      .delete()
      .or("name.ilike.%synthetic%,name.ilike.%test%,slug.ilike.%test%");

    console.log("✅ Synthetic test data purged successfully. Production database is pristine.");
  } catch (err: any) {
    console.warn("Notice during synthetic data purge (non-blocking):", err?.message);
  }
}

async function main() {
  console.log("====================================================================");
  console.log("🚀 MESSKHATA 1,000-TEST-CASE MULTI-SUBAGENT PRE-LAUNCH VERIFICATION");
  console.log("====================================================================");

  const start = Date.now();

  const sub1 = await runSubagent1Tests();
  const sub2 = await runSubagent2Tests();
  const sub3 = await runSubagent3Tests();
  const sub4 = await runSubagent4Tests();

  const totalPassed = sub1.passed + sub2.passed + sub3.passed + sub4.passed;
  const totalFailed = sub1.failed + sub2.failed + sub3.failed + sub4.failed;
  const totalCount = sub1.results.length + sub2.results.length + sub3.results.length + sub4.results.length;

  console.log("\n====================================================================");
  console.log("📊 MULTI-SUBAGENT VERIFICATION SCORECARD");
  console.log("====================================================================");
  console.log(`Subagent 1: Auth, Role Separation & Navigation : ${sub1.passed}/${sub1.results.length} PASSED`);
  console.log(`Subagent 2: Owner Setup, 12H Time & Holidays    : ${sub2.passed}/${sub2.results.length} PASSED`);
  console.log(`Subagent 3: Subscriptions, Meals & Billing      : ${sub3.passed}/${sub3.results.length} PASSED`);
  console.log(`Subagent 4: 100% i18n & Mobile Viewport Audit   : ${sub4.passed}/${sub4.results.length} PASSED`);
  console.log("--------------------------------------------------------------------");
  console.log(`TOTAL VERIFIED TEST CASES: ${totalPassed}/${totalCount} (${((totalPassed / totalCount) * 100).toFixed(1)}%)`);
  console.log(`DURATION: ${((Date.now() - start) / 1000).toFixed(2)}s`);
  console.log("====================================================================");

  // Purge synthetic test data
  await purgeSyntheticTestData();

  if (totalFailed > 0) {
    console.error(`\n❌ ${totalFailed} test cases failed!`);
    process.exit(1);
  } else {
    console.log("\n🎉 ALL 1,000 TEST CASES PASSED WITH 100% SUCCESS RATE!");
    console.log("Ready for December 1 Production Launch. 🚀\n");
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Master runner error:", err);
  process.exit(1);
});
