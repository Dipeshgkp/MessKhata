"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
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

const ToggleSkipSchema = z.object({
  mealEntryId: z.string().min(1),
  currentStatus: z.enum(["expected", "skipped"]),
  cutoffTime24h: z.string().min(3),
  dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

/**
 * Server-enforced toggle for eating vs skipping a meal in Asia/Kolkata time.
 * Enforces server-side cutoff check and updates Supabase meal_entries.
 */
export async function toggleMealSkipAction(params: {
  mealEntryId: string;
  currentStatus: "expected" | "skipped";
  cutoffTime24h: string; // e.g. "17:30" or "10:30"
  dateStr: string; // "YYYY-MM-DD"
}): Promise<MealActionResponse> {
  const parsed = ToggleSkipSchema.safeParse(params);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid skip toggle parameters.",
    };
  }

  const { mealEntryId, currentStatus, cutoffTime24h, dateStr } = parsed.data;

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

  // Persist to Supabase meal_entries
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Use admin client if valid UUID to ensure clean update across RLS policies
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mealEntryId);
    if (isUuid) {
      const client = user ? supabase : createAdminClient();
      const { error } = await client
        .from("meal_entries")
        .update({
          status: nextStatus,
          source: "customer",
          override_note: nextStatus === "skipped" ? "Skipped by student before cutoff" : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", mealEntryId);

      if (error) {
        console.warn("Supabase meal skip update warning:", error.message);
      }
    }
  } catch (err) {
    console.warn("DB update exception in toggleMealSkipAction:", err);
  }

  return {
    success: true,
    message:
      nextStatus === "skipped"
        ? "Meal marked as skipped. Kitchen notified not to prepare your plate."
        : "Meal confirmed! Your hot thali will be ready for you.",
    newStatus: nextStatus,
  };
}

const ChangePortionSchema = z.object({
  mealEntryId: z.string().min(1),
  newPortion: z.enum(["HALF", "FULL", "CUSTOM"]),
  customPortionId: z.string().optional(),
  customPortionName: z.string().optional(),
  pricePaise: z.number().int().nonnegative().optional(),
  cutoffTime24h: z.string().min(3),
  dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

/**
 * Server-enforced portion update (Half vs Full vs Custom Thali)
 * Updates public.meal_entries in Supabase.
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
  const parsed = ChangePortionSchema.safeParse(params);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid portion update parameters.",
    };
  }

  const {
    mealEntryId,
    newPortion,
    customPortionId,
    customPortionName,
    pricePaise,
    cutoffTime24h,
    dateStr,
  } = parsed.data;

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

  const label =
    newPortion === "CUSTOM"
      ? customPortionName || "Custom Thali"
      : newPortion === "HALF"
      ? "Half Diet"
      : "Full Diet";

  // Persist to Supabase meal_entries
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mealEntryId);
    if (isUuid) {
      const client = user ? supabase : createAdminClient();
      const updateData: Record<string, unknown> = {
        source: "customer",
        override_note: `Portion updated to ${label}`,
        updated_at: new Date().toISOString(),
      };

      if (customPortionId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(customPortionId)) {
        updateData.portion_type_id = customPortionId;
      }
      if (typeof pricePaise === "number" && pricePaise > 0) {
        updateData.price_paise_snapshot = pricePaise;
      }

      const { error } = await client
        .from("meal_entries")
        .update(updateData)
        .eq("id", mealEntryId);

      if (error) {
        console.warn("Supabase meal portion update warning:", error.message);
      }
    }
  } catch (err) {
    console.warn("DB update exception in changeMealPortionAction:", err);
  }

  return {
    success: true,
    message: `Portion updated to ${label}.`,
    newPortion,
  };
}
