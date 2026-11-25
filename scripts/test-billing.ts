/**
 * Comprehensive Unit Test for MessKhata Billing Logic
 */

import {
  calculatePayPerMeal,
  calculateFlatPlanBilling,
  calculateSpecialAddonCharges,
  calculateKhataBalance,
  formatWhatsAppReminderMessage,
  generateDuesCsv,
  MealBillingRecord,
  LedgerItem,
} from "../lib/domain/billing";
import { formatPaise, rupeesToPaise } from "../lib/domain/currency";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ PASSED: ${message}`);
  }
}

console.log("=== RUNNING MESSKHATA BILLING UNIT TESTS ===\n");

// Test 1: Pay-per-meal calculation
{
  const mockMeals: MealBillingRecord[] = [
    {
      id: "m-1",
      date: "2026-11-20",
      slotName: "Lunch",
      status: "eaten",
      pricePaise: 8000, // ₹80 Full
    },
    {
      id: "m-2",
      date: "2026-11-20",
      slotName: "Dinner",
      status: "eaten",
      pricePaise: 6000, // ₹60 Half
    },
    {
      id: "m-3",
      date: "2026-11-21",
      slotName: "Lunch",
      status: "skipped",
      pricePaise: 8000,
    },
    {
      id: "m-4",
      date: "2026-11-21",
      slotName: "Dinner",
      status: "expected", // Not eaten yet
      pricePaise: 8000,
    },
    {
      id: "m-5",
      date: "2026-11-22",
      slotName: "Dinner",
      status: "eaten",
      pricePaise: 8000,
      isSpecialMeal: true,
      specialAddonPaise: 4000, // +₹40 Chicken special
    },
  ];

  // 1a: Only marked eaten
  const eatenOnlyResult = calculatePayPerMeal(mockMeals, { countOnlyMarkedEaten: true });
  // m-1: 8000, m-2: 6000, m-5: 8000 + 4000 = 12000. Total = 26000 (₹260)
  assert(
    eatenOnlyResult.totalPaise === 26000,
    `Eaten-only total should be 26000 paise (₹260), got ${eatenOnlyResult.totalPaise}`
  );
  assert(eatenOnlyResult.eatenCount === 3, "Eaten count should be 3");
  assert(eatenOnlyResult.skippedCount === 1, "Skipped count should be 1");
  assert(eatenOnlyResult.specialAddonsPaise === 4000, "Special addon paise should be 4000");

  // 1b: Expected + Eaten (strict booking)
  const allExpectedResult = calculatePayPerMeal(mockMeals, { countOnlyMarkedEaten: false });
  // m-1 (8000) + m-2 (6000) + m-4 (8000) + m-5 (12000) = 34000 paise
  assert(
    allExpectedResult.totalPaise === 34000,
    `All unskipped total should be 34000 paise, got ${allExpectedResult.totalPaise}`
  );
}

// Test 2: Monthly Flat Plan with Skip Credits and Pro-rating
{
  const monthlyParams = {
    cyclePricePaise: 300000, // ₹3,000 / month
    cycleDays: 30, // ₹100 / day
    activeDaysInCycle: 30,
    skipsBeforeCutoffCount: 8,
    skipRule: {
      enabled: true,
      creditPerSkipPaise: 5000, // ₹50 credit per skip
      maxSkipsPerCycle: 5, // Cap at 5 skips = ₹250 max credit
    },
    pausedDaysInCycle: 0,
  };

  const result = calculateFlatPlanBilling(monthlyParams);
  assert(result.creditedSkipsCount === 5, "Credited skips should cap at 5");
  assert(result.totalSkipCreditPaise === 25000, "Total skip credit should be 25000 paise (₹250)");
  assert(result.netChargePaise === 275000, "Net charge should be 275000 paise (₹2,750)");
}

// Test 3: Mid-cycle join pro-rating and pause freeze
{
  const midCycleParams = {
    cyclePricePaise: 300000, // ₹3,000
    cycleDays: 30, // ₹100 / day
    activeDaysInCycle: 15, // Joined middle of month -> 15 days = ₹1,500
    skipsBeforeCutoffCount: 2,
    skipRule: {
      enabled: true,
      creditPerSkipPaise: 5000, // ₹50
      maxSkipsPerCycle: 5,
    },
    pausedDaysInCycle: 3, // Paused for 3 days = -₹300
  };

  const result = calculateFlatPlanBilling(midCycleParams);
  // Pro-rated base: 15 * 10000 = 150000 (₹1,500)
  assert(result.proRatedBaseChargePaise === 150000, "Pro-rated base should be 150000 paise");
  // Pause deduction: 3 * 10000 = 30000 (₹300)
  assert(result.pauseDeductionPaise === 30000, "Pause deduction should be 30000 paise");
  // Skip credit: 2 * 5000 = 10000 (₹100)
  assert(result.totalSkipCreditPaise === 10000, "Skip credit should be 10000 paise");
  // Net charge: 150000 - 30000 - 10000 = 110000 (₹1,100)
  assert(result.netChargePaise === 110000, "Net charge should be 110000 paise (₹1,100)");
}

// Test 4: Special Meal Addon Sum
{
  const addons = [
    { specialAddonPaise: 4000 },
    { specialAddonPaise: 5000 },
    { specialAddonPaise: 3000 },
  ];
  const total = calculateSpecialAddonCharges(addons);
  assert(total === 12000, "Special addons total should be 12000 paise (₹120)");
}

// Test 5: Khata Double-Entry Running Balance
{
  const entries: LedgerItem[] = [
    {
      id: "l-1",
      membershipId: "mem-1",
      type: "charge",
      amountPaise: 300000, // Monthly fee ₹3,000
      date: "2026-11-01",
      method: "system",
      note: "November Monthly Subscription",
    },
    {
      id: "l-2",
      membershipId: "mem-1",
      type: "credit",
      amountPaise: 20000, // ₹200 skip credits
      date: "2026-11-15",
      method: "system",
      note: "4 verified skips before cutoff",
    },
    {
      id: "l-3",
      membershipId: "mem-1",
      type: "payment",
      amountPaise: 200000, // ₹2,000 UPI payment
      date: "2026-11-16",
      method: "upi",
      note: "Partial payment via PhonePe",
    },
    {
      id: "l-4",
      membershipId: "mem-1",
      type: "adjustment",
      amountPaise: 10000, // ₹100 credit adjustment for mess closed on Diwali
      date: "2026-11-18",
      method: "system",
      note: "Credit adjustment: Diwali day mess holiday",
    },
  ];

  const khata = calculateKhataBalance(entries);
  // Charges: 300000
  // Payments: 200000
  // Credits: 20000
  // Adjustment credit: 10000
  // Remaining due: 300000 - 200000 - 20000 - 10000 = 70000 (₹700)
  assert(khata.balancePaise === 70000, `Remaining balance should be 70000 paise (₹700), got ${khata.balancePaise}`);
  assert(khata.isDue === true, "Account should be in DUE status");
  assert(khata.formattedBalance === "₹700", "Formatted balance should be ₹700");

  // Advance test
  const overpaidEntries: LedgerItem[] = [
    ...entries,
    {
      id: "l-5",
      membershipId: "mem-1",
      type: "payment",
      amountPaise: 100000, // Pays extra ₹1,000
      date: "2026-11-20",
      method: "cash",
      note: "Cash advance",
    },
  ];
  const advanceKhata = calculateKhataBalance(overpaidEntries);
  // 70000 - 100000 = -30000 (₹300 advance)
  assert(advanceKhata.balancePaise === -30000, "Balance should be -30000 paise (₹300 advance)");
  assert(advanceKhata.isAdvance === true, "Account should be in ADVANCE status");
}

// Test 6: WhatsApp Reminder Generator
{
  const wa = formatWhatsAppReminderMessage({
    customerName: "Aakash Verma",
    phone: "+91 98765 43210",
    messName: "Annapurna Mess",
    balancePaise: 142000,
    upiId: "annapurna@okaxis",
    cycleMonth: "November 2026",
  });

  assert(wa.rawMessage.includes("Aakash Verma"), "Message should include student name");
  assert(wa.rawMessage.includes("₹1,420"), "Message should include formatted ₹1,420");
  assert(wa.rawMessage.includes("annapurna@okaxis"), "Message should include UPI ID");
  assert(wa.waLink.startsWith("https://wa.me/919876543210"), "wa.me link should have normalized country code");
}

// Test 7: CSV Dues Generation
{
  const csv = generateDuesCsv([
    {
      name: "Rohit Sharma",
      phone: "9876543210",
      planName: "Monthly Flat (₹3,000)",
      balancePaise: 80000,
      status: "Due",
      lastPaymentDate: "2026-11-10",
      note: "Room 102",
    },
    {
      name: "Sneha Patil",
      phone: "9876543211",
      planName: "Pay-Per-Meal",
      balancePaise: 0,
      status: "Settled",
      lastPaymentDate: "2026-11-24",
      note: "Full cleared",
    },
  ]);

  assert(csv.includes("Rohit Sharma"), "CSV should contain Rohit Sharma");
  assert(csv.includes("800.00"), "CSV should contain 800.00 rupees");
  assert(csv.includes("Settled"), "CSV should contain Settled status");
}

console.log("\n🎉 ALL BILLING DOMAIN TESTS PASSED PERFECTLY!\n");
