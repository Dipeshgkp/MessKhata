import {
  validateNoSlotOverlaps,
  validatePortionPrices,
  calculateCutoffDate,
  timeStringToMinutes,
} from "../lib/domain/schedule";

function runTests() {
  console.log("=== Running MessKhata Schedule Domain Unit Tests ===");

  // Test 1: timeStringToMinutes
  const mins1230 = timeStringToMinutes("12:30");
  if (mins1230 !== 750) throw new Error(`Expected 750, got ${mins1230}`);
  console.log("✓ timeStringToMinutes('12:30') = 750 mins");

  // Test 2: Valid Non-overlapping Slots (Lunch & Dinner)
  const validSlots = [
    {
      name: "Lunch",
      startTime: "12:30",
      endTime: "14:30",
      openWeekdays: [1, 2, 3, 4, 5, 6],
      cutoffType: "hours_before" as const,
      cutoffHours: 2,
    },
    {
      name: "Dinner",
      startTime: "19:30",
      endTime: "21:30",
      openWeekdays: [1, 2, 3, 4, 5, 6],
      cutoffType: "hours_before" as const,
      cutoffHours: 2,
    },
  ];

  const validRes = validateNoSlotOverlaps(validSlots);
  if (!validRes.isValid) throw new Error("Expected valid slots to pass");
  console.log("✓ Non-overlapping Lunch and Dinner validated successfully");

  // Test 3: Overlapping Slots on same day
  const overlappingSlots = [
    {
      name: "Lunch",
      startTime: "12:00",
      endTime: "14:30",
      openWeekdays: [1, 2, 3],
      cutoffType: "hours_before" as const,
    },
    {
      name: "Snacks",
      startTime: "14:00",
      endTime: "16:00",
      openWeekdays: [3, 4, 5],
      cutoffType: "hours_before" as const,
    },
  ];

  const overlapRes = validateNoSlotOverlaps(overlappingSlots);
  if (overlapRes.isValid) throw new Error("Expected overlap to fail on Wednesday (3)");
  console.log(`✓ Overlapping slots caught correctly: "${overlapRes.conflictMessage}"`);

  // Test 4: Time overlap but completely different days (e.g. Mon-Fri vs Sun)
  const diffDaysSlots = [
    {
      name: "Weekday Lunch",
      startTime: "12:00",
      endTime: "14:00",
      openWeekdays: [1, 2, 3, 4, 5],
      cutoffType: "hours_before" as const,
    },
    {
      name: "Sunday Feast",
      startTime: "12:30",
      endTime: "15:00",
      openWeekdays: [0], // Sunday only
      cutoffType: "hours_before" as const,
    },
  ];

  const diffDaysRes = validateNoSlotOverlaps(diffDaysSlots);
  if (!diffDaysRes.isValid) throw new Error("Expected different days to pass without conflict");
  console.log("✓ Time overlap on disjoint weekdays permitted cleanly");

  // Test 5: Portion Price Validation
  const validPortions = [
    { name: "Half Diet", pricePaise: 6000, isDefault: false },
    { name: "Full Diet", pricePaise: 8000, isDefault: true },
  ];
  const portionRes = validatePortionPrices(validPortions);
  if (!portionRes.isValid) throw new Error("Expected valid portions to pass");
  console.log("✓ Valid portion prices (Half ₹60, Full ₹80) validated");

  // Test 6: Zero or negative portion price
  const invalidPortionRes = validatePortionPrices([
    { name: "Free Meal", pricePaise: 0, isDefault: true },
  ]);
  if (invalidPortionRes.isValid) throw new Error("Expected 0 paise price to fail");
  console.log(`✓ Zero price rejection caught: "${invalidPortionRes.error}"`);

  // Test 7: Cutoff Date Calculation
  const cutoffHoursBefore = calculateCutoffDate({
    mealDateStr: "2026-11-26",
    startTimeStr: "19:30",
    cutoffType: "hours_before",
    cutoffHours: 2,
  });
  // 19:30 - 2 hours = 17:30 IST = 12:00 UTC
  const utcHours = cutoffHoursBefore.getUTCHours();
  const utcMins = cutoffHoursBefore.getUTCMinutes();
  if (utcHours !== 12 || utcMins !== 0) {
    throw new Error(`Expected 12:00 UTC (17:30 IST), got ${utcHours}:${utcMins} UTC`);
  }
  console.log("✓ Cutoff for 'hours_before' (2h before 19:30 = 17:30 IST) verified");

  console.log("\nALL SCHEDULE DOMAIN TESTS PASSED SUCCESSFULLY!");
}

runTests();
