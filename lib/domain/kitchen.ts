/**
 * Pure domain logic for Kitchen Headcount KPIs, Cook Slip generation,
 * and post-cutoff override tracking.
 */

export interface KitchenMealRecord {
  id: string;
  name: string;
  phone?: string;
  status: "expected" | "eaten" | "skipped" | "no_show";
  portion: "HALF" | "FULL" | "CUSTOM";
  customPortionName?: string;
  isSpecialOptIn?: boolean;
  isSpecial?: boolean;
  pricePaise: number;
  overrideNote?: string;
  isWalkIn?: boolean;
}

export interface KitchenHeadcountKPIs {
  totalPlatesToCook: number;
  fullPlates: number;
  halfPlates: number;
  customPlates: number;
  customBreakdown: Record<string, number>;
  skippedPlates: number;
  specialCount: number;
  specialOptIns: number;
  eatenPlates: number;
  expectedRevenuePaise: number;
  totalExpectedRevenuePaise: number;
  eatenRevenuePaise: number;
  markedEatenRevenuePaise: number;
}

/**
 * Computes exact kitchen KPIs from a list of meal records for a slot.
 */
export function calculateKitchenKPIs(records: KitchenMealRecord[]): KitchenHeadcountKPIs {
  let fullPlates = 0;
  let halfPlates = 0;
  let customPlates = 0;
  const customBreakdown: Record<string, number> = {};
  let skippedPlates = 0;
  let specialCount = 0;
  let eatenPlates = 0;
  let expectedRevenuePaise = 0;
  let eatenRevenuePaise = 0;

  for (const record of records) {
    if (record.status === "skipped") {
      skippedPlates++;
      continue;
    }

    // Plate is to be cooked (expected, eaten, or no_show before cutoff)
    if (record.portion === "FULL") {
      fullPlates++;
    } else if (record.portion === "HALF") {
      halfPlates++;
    } else if (record.portion === "CUSTOM") {
      customPlates++;
      const optionName = record.customPortionName || "Custom Thali";
      customBreakdown[optionName] = (customBreakdown[optionName] || 0) + 1;
    }

    if (record.isSpecialOptIn || record.isSpecial) {
      specialCount++;
    }

    expectedRevenuePaise += record.pricePaise;

    if (record.status === "eaten") {
      eatenPlates++;
      eatenRevenuePaise += record.pricePaise;
    }
  }

  const totalPlatesToCook = fullPlates + halfPlates + customPlates;

  return {
    totalPlatesToCook,
    fullPlates,
    halfPlates,
    customPlates,
    customBreakdown,
    skippedPlates,
    specialCount,
    specialOptIns: specialCount,
    eatenPlates,
    expectedRevenuePaise,
    totalExpectedRevenuePaise: expectedRevenuePaise,
    eatenRevenuePaise,
    markedEatenRevenuePaise: eatenRevenuePaise,
  };
}

/**
 * Formats a clean, high-clarity Cook Slip string formatted for WhatsApp broadcast.
 */
export function formatWhatsAppCookSlip(params: {
  messName: string;
  dateStr: string;
  slotName: string;
  servingTime: string;
  cutoffTime: string;
  kpis: KitchenHeadcountKPIs;
  menuSummary?: string;
  isCutoffPassed?: boolean;
}): string {
  const {
    messName,
    dateStr,
    slotName,
    servingTime,
    cutoffTime,
    kpis,
    menuSummary,
    isCutoffPassed = false,
  } = params;

  const customLines = Object.entries(kpis.customBreakdown || {}).map(
    ([optionName, count]) => `- ${optionName}: ${count}`
  );

  const statusText = isCutoffPassed
    ? "Status: LOCKED (Cutoff passed in Asia/Kolkata)"
    : "Status: LIVE HEADCOUNT (Pre-Cutoff in Asia/Kolkata)";

  const lines = [
    `*${messName.toUpperCase()} - KITCHEN COOK SLIP*`,
    `Date: ${dateStr} | Slot: ${slotName} (${servingTime})`,
    `Cutoff: ${cutoffTime}`,
    `----------------------------------------`,
    `*TOTAL PLATES TO COOK: ${kpis.totalPlatesToCook}*`,
    `- Full Thalis: ${kpis.fullPlates}`,
    `- Half Thalis: ${kpis.halfPlates}`,
    ...customLines,
    kpis.specialCount > 0 ? `- Special Feast Plates: ${kpis.specialCount}` : null,
    `- Skipped (Do Not Cook): ${kpis.skippedPlates}`,
    `----------------------------------------`,
    `Menu: ${menuSummary || "Not published yet for this slot"}\n----------------------------------------`,
    statusText,
    `Generated via MessKhata`,
  ].filter(Boolean);

  return lines.join("\n");
}
