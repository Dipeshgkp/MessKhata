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
  specialChoice?: "paneer" | "chicken" | null;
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
  paneerPlates: number;
  chickenPlates: number;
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
  let paneerPlates = 0;
  let chickenPlates = 0;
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

    if (record.specialChoice === "paneer") {
      paneerPlates++;
      specialCount++;
    } else if (record.specialChoice === "chicken") {
      chickenPlates++;
      specialCount++;
    } else if (record.isSpecialOptIn || record.isSpecial) {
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
    paneerPlates,
    chickenPlates,
    eatenPlates,
    expectedRevenuePaise,
    totalExpectedRevenuePaise: expectedRevenuePaise,
    eatenRevenuePaise,
    markedEatenRevenuePaise: eatenRevenuePaise,
  };
}

import { Language } from "@/lib/i18n/translations";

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
  language?: Language;
  specialPriceRupees?: number;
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
    language = "en",
    specialPriceRupees,
  } = params;

  const priceTag = specialPriceRupees ? ` (₹${specialPriceRupees})` : "";

  if (language === "hi") {
    const statusText = isCutoffPassed
      ? "स्थिति: अंतिम समय समाप्त (थाली संख्या तय)"
      : "स्थिति: गिनती जारी (अंतिम समय शेष)";
    const customLines = Object.entries(kpis.customBreakdown || {}).map(
      ([optionName, count]) => `- ${optionName}: ${count}`
    );
    const specialLines = (kpis.paneerPlates > 0 || kpis.chickenPlates > 0)
      ? [
          `- पनीर विशेष थाली: ${kpis.paneerPlates}`,
          `- चिकन विशेष थाली: ${kpis.chickenPlates}`,
        ]
      : (kpis.specialCount > 0 ? [`- विशेष दावत थाली${priceTag}: ${kpis.specialCount}`] : []);

    const lines = [
      `*${messName.toUpperCase()} - रसोईए की पर्ची (आज का खाना)*`,
      `तारीख: ${dateStr} | समय: ${slotName} (${servingTime})`,
      `अंतिम समय: ${cutoffTime}`,
      `----------------------------------------`,
      `*कुल बनाने योग्य थालियां: ${kpis.totalPlatesToCook}*`,
      `- पूरी थाली: ${kpis.fullPlates}`,
      `- आधी थाली: ${kpis.halfPlates}`,
      ...customLines,
      ...specialLines,
      `- छुट्टी पर (खाना न बनाएं): ${kpis.skippedPlates}`,
      `----------------------------------------`,
      `आज के व्यंजन: ${menuSummary || "अभी दर्ज नहीं किए गए"}\n----------------------------------------`,
      statusText,
      `मेसखाता (MessKhata) द्वारा प्रेषित`,
    ].filter(Boolean);

    return lines.join("\n");
  }

  if (language === "mr") {
    const statusText = isCutoffPassed
      ? "स्थिती: अंतिम वेळ संपली (मोजणी निश्चित)"
      : "स्थिती: थेट मोजणी सुरू (अंतिम वेळ बाकी)";
    const customLines = Object.entries(kpis.customBreakdown || {}).map(
      ([optionName, count]) => `- ${optionName}: ${count}`
    );
    const specialLines = (kpis.paneerPlates > 0 || kpis.chickenPlates > 0)
      ? [
          `- पनीर विशेष ताट: ${kpis.paneerPlates}`,
          `- चिकन विशेष ताट: ${kpis.chickenPlates}`,
        ]
      : (kpis.specialCount > 0 ? [`- विशेष मेजवानी ताट${priceTag}: ${kpis.specialCount}`] : []);

    const lines = [
      `*${messName.toUpperCase()} - स्वयंपाक्याची चिठ्ठी (आजचे जेवण)*`,
      `तारीख: ${dateStr} | वेळ: ${slotName} (${servingTime})`,
      `अंतिम वेळ: ${cutoffTime}`,
      `----------------------------------------`,
      `*एकूण बनवायची ताटे: ${kpis.totalPlatesToCook}*`,
      `- पूर्ण थाळी: ${kpis.fullPlates}`,
      `- अर्धी थाळी: ${kpis.halfPlates}`,
      ...customLines,
      ...specialLines,
      `- सुट्टीवर (जेवण बनवू नये): ${kpis.skippedPlates}`,
      `----------------------------------------`,
      `आजचे पदार्थ: ${menuSummary || "अद्याप नोंदवलेले नाहीत"}\n----------------------------------------`,
      statusText,
      `मेसखाता (MessKhata) द्वारे पाठवले`,
    ].filter(Boolean);

    return lines.join("\n");
  }

  const customLines = Object.entries(kpis.customBreakdown || {}).map(
    ([optionName, count]) => `- ${optionName}: ${count}`
  );

  const specialLines = (kpis.paneerPlates > 0 || kpis.chickenPlates > 0)
    ? [
        `- Paneer Special Plates: ${kpis.paneerPlates}`,
        `- Chicken Special Plates: ${kpis.chickenPlates}`,
      ]
    : (kpis.specialCount > 0 ? [`- Special Feast Plates${priceTag}: ${kpis.specialCount}`] : []);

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
    ...specialLines,
    `- Skipped (Do Not Cook): ${kpis.skippedPlates}`,
    `----------------------------------------`,
    `Menu: ${menuSummary || "Not published yet for this slot"}\n----------------------------------------`,
    statusText,
    `Generated via MessKhata`,
  ].filter(Boolean);

  return lines.join("\n");
}
