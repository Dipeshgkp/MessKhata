/**
 * MessKhata Billing Domain Logic
 * Handles integer paise financial accounting, plan calculations,
 * skip credit rules, pro-rating, WhatsApp reminders, and CSV exports.
 */

import { formatPaise } from "./currency";

export type LedgerEntryType = "charge" | "payment" | "credit" | "adjustment";
export type PaymentMethod = "cash" | "upi" | "system" | "other";

export interface LedgerItem {
  id: string;
  membershipId: string;
  type: LedgerEntryType;
  amountPaise: number; // Positive integer paise
  date: string; // YYYY-MM-DD
  note?: string;
  method?: PaymentMethod;
  createdAt?: string;
}

export type LedgerEntry = LedgerItem;

export interface MealBillingRecord {
  id: string;
  date?: string;
  slotName?: string;
  pricePaise?: number;
  pricePaiseSnapshot?: number;
  status: "expected" | "eaten" | "skipped" | "no_show";
  isSpecialMeal?: boolean;
  specialAddonPaise?: number;
  specialMealPricePaise?: number;
  skippedBeforeCutoff?: boolean;
}

export interface SkipCreditConfig {
  enabled: boolean;
  creditPerSkipPaise: number;
  maxSkipsPerCycle: number;
}

export interface FlatPlanBillingParams {
  cycleType?: "weekly" | "monthly";
  cyclePricePaise: number;
  cycleDays?: number;
  totalDaysInCycle?: number;
  activeDaysInCycle: number;
  pausedDaysInCycle?: number;
  skipsBeforeCutoffCount?: number;
  verifiedSkipsBeforeCutoff?: number;
  skipRule?: SkipCreditConfig;
  skipCreditConfig?: SkipCreditConfig;
  billingCycleType?: "calendar_first" | "joining_anniversary";
}

export interface FlatPlanBillingResult {
  baseChargePaise: number;
  proRatedBaseChargePaise: number;
  pauseDeductionPaise: number;
  totalSkipCreditPaise: number;
  skipCreditsPaise: number;
  creditedSkipsCount: number;
  netChargePaise: number;
  breakdown: string;
}

/**
 * 1. Pay-Per-Meal Calculation
 * Calculates total paise charge for a list of meal entries.
 */
export function calculatePayPerMeal(
  meals: MealBillingRecord[],
  options?: { countOnlyMarkedEaten?: boolean; countOnlyEaten?: boolean }
): {
  totalPaise: number;
  billableMealsCount: number;
  eatenCount: number;
  eatenMealsCount: number;
  skippedCount: number;
  skippedMealsCount: number;
  specialAddonsPaise: number;
  specialMealPaise: number;
} {
  const onlyEaten =
    options?.countOnlyMarkedEaten !== undefined
      ? options.countOnlyMarkedEaten
      : options?.countOnlyEaten ?? true;

  let totalPaise = 0;
  let billableMealsCount = 0;
  let eatenCount = 0;
  let skippedCount = 0;
  let specialAddonsPaise = 0;

  for (const meal of meals) {
    if (meal.status === "skipped") {
      skippedCount++;
      continue;
    }

    const isBillable = onlyEaten
      ? meal.status === "eaten"
      : meal.status === "eaten" || meal.status === "expected";

    if (isBillable) {
      billableMealsCount++;
      if (meal.status === "eaten") eatenCount++;

      const basePrice = meal.pricePaise ?? meal.pricePaiseSnapshot ?? 0;
      const addon = meal.specialAddonPaise ?? 0;
      const specialFullPrice = meal.specialMealPricePaise;

      let itemTotal = 0;
      if (specialFullPrice && specialFullPrice > 0) {
        itemTotal = specialFullPrice;
      } else {
        itemTotal = basePrice + addon;
      }

      if (addon > 0) {
        specialAddonsPaise += addon;
      } else if (specialFullPrice && specialFullPrice > basePrice) {
        specialAddonsPaise += specialFullPrice - basePrice;
      }

      totalPaise += itemTotal;
    }
  }

  return {
    totalPaise,
    billableMealsCount,
    eatenCount,
    eatenMealsCount: eatenCount,
    skippedCount,
    skippedMealsCount: skippedCount,
    specialAddonsPaise,
    specialMealPaise: specialAddonsPaise,
  };
}

/**
 * 2. Weekly / Monthly Flat Plan Billing with Skip Credits & Pro-Rating
 */
export function calculateFlatPlanBilling(
  params: FlatPlanBillingParams
): FlatPlanBillingResult {
  const totalDays = params.cycleDays ?? params.totalDaysInCycle ?? 30;
  const cyclePrice = params.cyclePricePaise;
  const activeDays = params.activeDaysInCycle;
  const pausedDays = params.pausedDaysInCycle ?? 0;
  const skipsCount = params.skipsBeforeCutoffCount ?? params.verifiedSkipsBeforeCutoff ?? 0;
  const rule = params.skipRule ?? params.skipCreditConfig;

  if (totalDays <= 0 || cyclePrice <= 0) {
    return {
      baseChargePaise: 0,
      proRatedBaseChargePaise: 0,
      pauseDeductionPaise: 0,
      totalSkipCreditPaise: 0,
      skipCreditsPaise: 0,
      creditedSkipsCount: 0,
      netChargePaise: 0,
      breakdown: "Invalid cycle parameters",
    };
  }

  // Daily rate in integer paise
  const dailyRatePaise = Math.round(cyclePrice / totalDays);

  // Mid-cycle join pro-rating (only on calendar_first; on joining_anniversary, full monthly rate is charged)
  const isRollingCycle = params.billingCycleType === "joining_anniversary";
  const billableDays = isRollingCycle ? totalDays : Math.min(Math.max(activeDays, 0), totalDays);
  const proRatedBaseChargePaise =
    (billableDays === totalDays || isRollingCycle)
      ? cyclePrice
      : Math.round(dailyRatePaise * billableDays);

  // Pause deductions
  const effectivePausedDays = Math.min(Math.max(pausedDays, 0), billableDays);
  const pauseDeductionPaise = Math.round(dailyRatePaise * effectivePausedDays);

  // Skip credits
  let totalSkipCreditPaise = 0;
  let creditedSkipsCount = 0;

  if (rule && rule.enabled && rule.creditPerSkipPaise > 0) {
    creditedSkipsCount = Math.min(Math.max(skipsCount, 0), rule.maxSkipsPerCycle);
    totalSkipCreditPaise = creditedSkipsCount * rule.creditPerSkipPaise;
  }

  const netChargePaise = Math.max(
    0,
    proRatedBaseChargePaise - pauseDeductionPaise - totalSkipCreditPaise
  );

  const breakdown = [
    `Base: ${formatPaise(proRatedBaseChargePaise)} (${billableDays}/${totalDays} days)`,
    effectivePausedDays > 0 ? `Pause deduction: -${formatPaise(pauseDeductionPaise)}` : null,
    creditedSkipsCount > 0 ? `Skip credits: -${formatPaise(totalSkipCreditPaise)} (${creditedSkipsCount} skips)` : null,
    `Net: ${formatPaise(netChargePaise)}`,
  ]
    .filter(Boolean)
    .join(" | ");

  return {
    baseChargePaise: cyclePrice,
    proRatedBaseChargePaise,
    pauseDeductionPaise,
    totalSkipCreditPaise,
    skipCreditsPaise: totalSkipCreditPaise,
    creditedSkipsCount,
    netChargePaise,
    breakdown,
  };
}

/**
 * 3. Special Add-on Charges Sum
 */
export function calculateSpecialAddonCharges(
  specialOptIns: Array<{
    specialPricePaise?: number;
    standardPricePaise?: number;
    specialAddonPaise?: number;
  }>
): number {
  let total = 0;
  for (const item of specialOptIns) {
    if (item.specialAddonPaise !== undefined) {
      total += item.specialAddonPaise;
    } else if (item.specialPricePaise !== undefined) {
      const diff = item.standardPricePaise
        ? Math.max(0, item.specialPricePaise - item.standardPricePaise)
        : item.specialPricePaise;
      total += diff;
    }
  }
  return total;
}

/**
 * 4. Running Khata Balance & Double-Entry Summary
 * Positive balance = Member owes mess (Due).
 * Negative balance = Member has overpaid/advance (Advance).
 * Zero = Clear.
 */
export function calculateKhataBalance(entries: LedgerItem[]): {
  totalChargesPaise: number;
  totalPaymentsPaise: number;
  totalCreditsPaise: number;
  totalAdjustmentsPaise: number;
  balancePaise: number;
  formattedBalance: string;
  isDue: boolean;
  isAdvance: boolean;
  isClear: boolean;
  status: "due" | "advance" | "clear";
} {
  let totalChargesPaise = 0;
  let totalPaymentsPaise = 0;
  let totalCreditsPaise = 0;
  let totalAdjustmentsPaise = 0;

  for (const entry of entries) {
    switch (entry.type) {
      case "charge":
        totalChargesPaise += entry.amountPaise;
        break;
      case "payment":
        totalPaymentsPaise += entry.amountPaise;
        break;
      case "credit":
        totalCreditsPaise += entry.amountPaise;
        break;
      case "adjustment":
        // Adjustments can reduce or increase due. If positive, reduces due like a credit.
        totalAdjustmentsPaise += entry.amountPaise;
        break;
    }
  }

  // Balance due = charges - payments - credits - adjustments
  const balancePaise =
    totalChargesPaise - totalPaymentsPaise - totalCreditsPaise - totalAdjustmentsPaise;

  const isDue = balancePaise > 0;
  const isAdvance = balancePaise < 0;
  const isClear = balancePaise === 0;

  return {
    totalChargesPaise,
    totalPaymentsPaise,
    totalCreditsPaise,
    totalAdjustmentsPaise,
    balancePaise,
    formattedBalance: formatPaise(Math.abs(balancePaise)),
    isDue,
    isAdvance,
    isClear,
    status: isDue ? "due" : isAdvance ? "advance" : "clear",
  };
}

export const calculateRunningBalance = calculateKhataBalance;

import { Language } from "@/lib/i18n/translations";

/**
 * 5. WhatsApp Reminder Generator
 */
export function formatWhatsAppReminderMessage(params: {
  customerName: string;
  phone: string;
  messName: string;
  balancePaise: number;
  upiId?: string;
  cycleMonth?: string;
  language?: Language;
  itemizedSummary?: {
    regularPaise?: number;
    specialPaise?: number;
    skipsPaise?: number;
    paidPaise?: number;
    previousMonthPaise?: number;
    currentMonthPaise?: number;
  };
}): {
  rawMessage: string;
  waLink: string;
} {
  const formattedAmount = formatPaise(params.balancePaise);
  const upiLine = params.upiId ? `\nUPI ID: *${params.upiId}*` : "";
  const period = params.cycleMonth || "current cycle";
  const language = params.language || "en";
  const summary = params.itemizedSummary;

  let breakdownText = "";
  if (summary) {
    if (language === "hi") {
      breakdownText = `\n\n📋 *बिल का विवरण:*\n• नियमित भोजन: ${formatPaise(summary.regularPaise || 0)}\n• विशेष भोजन: ${formatPaise(summary.specialPaise || 0)}\n• खाना रद्द छूट: -${formatPaise(summary.skipsPaise || 0)}\n• जमा राशि: -${formatPaise(summary.paidPaise || 0)}`;
    } else if (language === "mr") {
      breakdownText = `\n\n📋 *बिलाचा तपशील:*\n• नियमित जेवण: ${formatPaise(summary.regularPaise || 0)}\n• स्पेशल जेवण: ${formatPaise(summary.specialPaise || 0)}\n• जेवण रद्द सूट: -${formatPaise(summary.skipsPaise || 0)}\n• जमा रक्कम: -${formatPaise(summary.paidPaise || 0)}`;
    } else {
      breakdownText = `\n\n📋 *Bill Breakdown:*\n• Regular Meals: ${formatPaise(summary.regularPaise || 0)}\n• Special Meals: ${formatPaise(summary.specialPaise || 0)}\n• Skips Saved: -${formatPaise(summary.skipsPaise || 0)}\n• Paid / Advance: -${formatPaise(summary.paidPaise || 0)}`;
    }
  }

  let rawMessage = "";
  if (language === "hi") {
    rawMessage = `नमस्ते ${params.customerName} जी,

*${params.messName}* से आपका मेस शुल्क बकाया है (${period}):${breakdownText}

💰 कुल बकाया राशि: *${formattedAmount}*${params.upiId ? `\n📲 UPI पता: *${params.upiId}*` : ""}

आप मेसखाता पर अपनी थालियों का विवरण और हिसाब-किताब देख सकते हैं।

कृपया समय पर भुगतान करें।
धन्यवाद!
— मेसखाता (MessKhata) द्वारा प्रेषित`.trim();
  } else if (language === "mr") {
    rawMessage = `नमस्कार ${params.customerName},

*${params.messName}* कडून आपले मेसचे बिल बाकी आहे (${period}):${breakdownText}

💰 एकूण बाकी रक्कम: *${formattedAmount}*${params.upiId ? `\n📲 UPI पत्ता: *${params.upiId}*` : ""}

आपण मेसखाता वर आपल्या जेवणाचा सर्व तपशील आणि हिशोब तपासू शकता.

कृपया वेळेत पैसे जमा करावेत ही नम्र विनंती.
धन्यवाद!
— मेसखाता (MessKhata) द्वारे पाठवले`.trim();
  } else {
    rawMessage = `Namaste ${params.customerName},

This is a gentle payment reminder from *${params.messName}* for ${period}.${breakdownText}

💰 Outstanding Balance: *${formattedAmount}*${upiLine}

You can view your detailed meal entries, skip credits, and passbook on MessKhata.

Thank you!
— Sent via MessKhata`.trim();
  }

  const cleanPhone = params.phone.replace(/[^0-9]/g, "");
  const normalizedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const encoded = encodeURIComponent(rawMessage);
  const waLink = `https://wa.me/${normalizedPhone}?text=${encoded}`;

  return { rawMessage, waLink };
}

export const generateWhatsAppPaymentReminder = formatWhatsAppReminderMessage;

/**
 * 6. CSV Export Generator
 */
export interface MemberDuesExportItem {
  name: string;
  phone: string;
  planName: string;
  balancePaise: number;
  status: string;
  lastPaymentDate?: string;
  note?: string;
}

export function generateDuesCsv(members: MemberDuesExportItem[]): string {
  const headers = [
    "Customer Name",
    "Phone",
    "Billing Plan",
    "Balance (₹)",
    "Status",
    "Last Payment Date",
    "Room / Note",
  ];

  const escapeCell = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = members.map((m) => [
    m.name,
    m.phone,
    m.planName,
    (m.balancePaise / 100).toFixed(2),
    m.status,
    m.lastPaymentDate || "No payments yet",
    m.note || "",
  ]);

  return [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ].join("\n");
}
