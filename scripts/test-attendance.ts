import { generateRollingMealEntries, SlotConfig } from "../lib/domain/attendance";

function runAttendanceTests() {
  console.log("=== Running Rolling Meal Entries Generation Unit Tests ===");

  const slots: SlotConfig[] = [
    {
      id: "slot-lunch",
      name: "Lunch",
      openWeekdays: [1, 2, 3, 4, 5, 6], // Mon-Sat (Sunday closed)
      defaultPortionTypeId: "portion-full",
      defaultPricePaise: 8000,
    },
    {
      id: "slot-dinner",
      name: "Dinner",
      openWeekdays: [1, 2, 3, 4, 5, 6, 0], // All 7 days
      defaultPortionTypeId: "portion-full",
      defaultPricePaise: 8000,
    },
  ];

  // 14 days starting on a Monday (2026-11-02 is Monday)
  const entries = generateRollingMealEntries({
    messId: "mess-123",
    membershipId: "member-456",
    startDateStr: "2026-11-02",
    daysAhead: 14,
    slots,
    holidays: [
      { date: "2026-11-04" }, // Full day holiday on Wednesday
      { date: "2026-11-06", slotId: "slot-lunch" }, // Lunch only holiday on Friday
    ],
    pauses: [
      { fromDate: "2026-11-09", toDate: "2026-11-10" }, // 2 days vacation pause
    ],
    defaultPortions: {
      "slot-lunch": { portionTypeId: "portion-half", pricePaise: 6000 },
    },
  });

  console.log(`✓ Total generated entries for 14 days: ${entries.length}`);

  // Test 1: Full day holiday check on 2026-11-04
  const nov4Entries = entries.filter((e) => e.date === "2026-11-04");
  if (nov4Entries.length !== 0) {
    throw new Error(`Expected 0 entries on full holiday 2026-11-04, got ${nov4Entries.length}`);
  }
  console.log("✓ Full day holiday (2026-11-04) skipped both slots completely");

  // Test 2: Lunch-only holiday on 2026-11-06
  const nov6Lunch = entries.find((e) => e.date === "2026-11-06" && e.slotId === "slot-lunch");
  const nov6Dinner = entries.find((e) => e.date === "2026-11-06" && e.slotId === "slot-dinner");
  if (nov6Lunch || !nov6Dinner) {
    throw new Error("Expected lunch skipped and dinner present on 2026-11-06");
  }
  console.log("✓ Slot-specific holiday (2026-11-06) skipped lunch while dinner was generated");

  // Test 3: Sunday Lunch closure check (2026-11-08 is Sunday)
  const nov8Lunch = entries.find((e) => e.date === "2026-11-08" && e.slotId === "slot-lunch");
  const nov8Dinner = entries.find((e) => e.date === "2026-11-08" && e.slotId === "slot-dinner");
  if (nov8Lunch || !nov8Dinner) {
    throw new Error("Sunday lunch should be omitted as Sunday is not in openWeekdays");
  }
  console.log("✓ Weekday filtering respected: Sunday lunch omitted, Sunday dinner present");

  // Test 4: Member Pause interval (2026-11-09 to 2026-11-10)
  const pauseEntries = entries.filter((e) => e.date === "2026-11-09" || e.date === "2026-11-10");
  const allSkipped = pauseEntries.every((e) => e.status === "skipped");
  if (!allSkipped || pauseEntries.length === 0) {
    throw new Error("Expected all paused date entries to have status 'skipped'");
  }
  console.log("✓ Member pause interval correctly flagged status as 'skipped'");

  // Test 5: Custom default portion check for lunch (Half ₹60 = 6000 paise)
  const regularLunch = entries.find((e) => e.slotId === "slot-lunch" && e.status === "expected");
  if (regularLunch?.portionTypeId !== "portion-half" || regularLunch?.pricePaiseSnapshot !== 6000) {
    throw new Error(`Expected half portion (6000 paise), got ${regularLunch?.pricePaiseSnapshot}`);
  }
  console.log("✓ Custom member default portion (Half ₹60) applied to lunch entries");

  console.log("\nALL ATTENDANCE DOMAIN TESTS PASSED SUCCESSFULLY!");
}

runAttendanceTests();
