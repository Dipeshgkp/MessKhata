"use server";

import { getMealCutoffStatus } from "@/lib/domain/cutoff";

export interface MealActionResponse {
  success: boolean;
  message: string;
  newStatus?: "expected" | "skipped";
  newPortion?: "HALF" | "FULL" | "CUSTOM";
  cutoffClosed?: boolean;
}

// In-memory debounce map to prevent double-tap race conditions
const recentActionTimestamps = new Map<string, number>();

/**
 * Server-enforced toggle for eating vs skipping a meal in Asia/Kolkata time.
 * Prevents late skips if cutoff has elapsed.
 */
export async function toggleMealSkipAction(params: {
  mealEntryId: string;
  currentStatus: "expected" | "skipped";
  cutoffTime24h: string; // e.g. "17:30" or "10:30"
  dateStr: string; // "YYYY-MM-DD"
}): Promise<MealActionResponse> {
  const { mealEntryId, currentStatus, cutoffTime24h, dateStr } = params;

  // Race condition guard: ignore requests within 600ms for the same entry
  const nowMs = Date.now();
  const lastCallMs = recentActionTimestamps.get(mealEntryId) || 0;
  if (nowMs - lastCallMs < 600) {
    return {
      success: false,
      message: "Please wait a moment between clicks.",
    };
  }
  recentActionTimestamps.set(mealEntryId, nowMs);

  // Enforce Asia/Kolkata cutoff rule
  const cutoffStatus = getMealCutoffStatus(cutoffTime24h);

  // If trying to skip and cutoff is passed for today's meal
  const todayIST = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  if (dateStr === todayIST && cutoffStatus.isPassed) {
    return {
      success: false,
      message: `Cutoff closed at ${cutoffStatus.formattedCutoffTime}. Changes cannot be made once kitchen preparation begins.`,
      cutoffClosed: true,
    };
  }

  // Toggle status
  const nextStatus = currentStatus === "expected" ? "skipped" : "expected";

  return {
    success: true,
    message:
      nextStatus === "skipped"
        ? "Meal marked as skipped. Kitchen notified not to prepare your plate."
        : "Meal confirmed! Your hot thali will be ready for you.",
    newStatus: nextStatus,
  };
}

/**
 * Server-enforced portion update (Half vs Full vs Custom Thali)
 */
export async function changeMealPortionAction(params: {
  mealEntryId: string;
  newPortion: "HALF" | "FULL" | "CUSTOM";
  customPortionId?: string;
  customPortionName?: string;
  pricePaise?: number;
  cutoffTime24h: string;
  dateStr: string;
}): Promise<MealActionResponse> {
  const { mealEntryId, newPortion, customPortionId, customPortionName, pricePaise, cutoffTime24h, dateStr } = params;

  const todayIST = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const cutoffStatus = getMealCutoffStatus(cutoffTime24h);
  if (dateStr === todayIST && cutoffStatus.isPassed) {
    return {
      success: false,
      message: `Cutoff closed at ${cutoffStatus.formattedCutoffTime}. Portion choice is locked for tonight.`,
      cutoffClosed: true,
    };
  }

  const label = newPortion === "CUSTOM"
    ? (customPortionName || "Custom Thali")
    : (newPortion === "HALF" ? "Half Diet" : "Full Diet");

  return {
    success: true,
    message: `Portion updated to ${label}.`,
    newPortion,
  };
}
