import {
  calculateKitchenKPIs,
  formatWhatsAppCookSlip,
  KitchenMealRecord,
} from "../lib/domain/kitchen";

function runKitchenTests() {
  console.log("=== Running Kitchen Headcount Domain Unit Tests ===");

  const records: KitchenMealRecord[] = [
    {
      id: "1",
      name: "Rahul Sharma",
      status: "eaten",
      portion: "FULL",
      isSpecialOptIn: true,
      pricePaise: 12000,
    },
    {
      id: "2",
      name: "Amit Verma",
      status: "expected",
      portion: "HALF",
      isSpecialOptIn: false,
      pricePaise: 6000,
    },
    {
      id: "3",
      name: "Vikram Joshi",
      status: "expected",
      portion: "FULL",
      isSpecialOptIn: false,
      pricePaise: 8000,
    },
    {
      id: "4",
      name: "Sneha Kulkarni",
      status: "skipped",
      portion: "FULL",
      isSpecialOptIn: false,
      pricePaise: 0,
    },
  ];

  const kpis = calculateKitchenKPIs(records);

  // Assertions
  if (kpis.totalPlatesToCook !== 3) {
    throw new Error(`Expected 3 plates to cook, got ${kpis.totalPlatesToCook}`);
  }
  console.log("✓ Total plates to cook (3: 2 Full, 1 Half, 1 Skipped) verified");

  if (kpis.fullPlates !== 2 || kpis.halfPlates !== 1 || kpis.skippedPlates !== 1) {
    throw new Error("Portion plate breakdown mismatch");
  }
  console.log("✓ Portion breakdown (Full: 2, Half: 1, Skipped: 1) verified");

  if (kpis.specialCount !== 1) {
    throw new Error("Special count mismatch");
  }
  console.log("✓ Special feast opt-in count verified (1)");

  if (kpis.expectedRevenuePaise !== 26000) {
    throw new Error(`Expected ₹260 (26000 paise), got ${kpis.expectedRevenuePaise}`);
  }
  console.log("✓ Expected revenue (₹260 = 26,000 paise) verified");

  // Cook Slip Formatting
  const slip = formatWhatsAppCookSlip({
    messName: "Annapurna Tiffin",
    dateStr: "26 Nov 2026",
    slotName: "Dinner",
    servingTime: "07:30 PM - 09:30 PM",
    cutoffTime: "05:30 PM IST",
    kpis,
    menuSummary: "Kolhapuri Chicken Curry, Dal Makhani, 3 Phulkas",
  });

  if (!slip.includes("TOTAL PLATES TO COOK: 3") || !slip.includes("Full Thalis: 2")) {
    throw new Error("Cook slip WhatsApp format missing required details");
  }
  console.log("✓ Formatted WhatsApp Cook Slip validated cleanly");

  console.log("\nALL KITCHEN DOMAIN TESTS PASSED SUCCESSFULLY!");
}

runKitchenTests();
