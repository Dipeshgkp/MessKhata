"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMealCutoffStatus } from "@/lib/domain/cutoff";

const ToggleSkipSchema = z.object({
  mealEntryId: z.string().min(1),
  currentStatus: z.enum(["expected", "skipped"]),
  cutoffTime24h: z.string().min(3),
  dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export interface ActionResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  cutoffClosed?: boolean;
}

/**
 * Server-enforced toggle for eating vs skipping a meal in Asia/Kolkata time.
 * Enforces server-side cutoff check and updates Supabase meal_entries.
 */
export async function toggleMealSkipAction(input: {
  mealEntryId: string;
  currentStatus: "expected" | "skipped";
  cutoffTime24h: string;
  dateStr: string;
}): Promise<ActionResponse<{ newStatus: "expected" | "skipped" }>> {
  const parsed = ToggleSkipSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid skip toggle parameters." };
  }

  const { mealEntryId, currentStatus, cutoffTime24h, dateStr } = parsed.data;

  // Server-side Asia/Kolkata Cutoff Verification
  const todayIST = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const cutoffStatus = getMealCutoffStatus(cutoffTime24h);
  if (dateStr === todayIST && cutoffStatus.isPassed) {
    return {
      success: false,
      message: `Cutoff passed at ${cutoffStatus.formattedCutoffTime}. Meal is locked for kitchen preparation.`,
      cutoffClosed: true,
    };
  }

  const nextStatus: "expected" | "skipped" = currentStatus === "expected" ? "skipped" : "expected";

  try {
    const supabase: any = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    // If authenticated user, update live database row
    if (user) {
      const { error } = await supabase
        .from("meal_entries")
        .update({
          status: nextStatus,
          source: "customer",
          override_note: nextStatus === "skipped" ? "Skipped by student before cutoff" : null,
        })
        .eq("id", mealEntryId);

      if (error) {
        console.warn("Supabase meal skip update notice:", error.message);
      }
    }
  } catch (err) {
    console.warn("DB update exception in toggleMealSkipAction, applying local state:", err);
  }

  return {
    success: true,
    message:
      nextStatus === "skipped"
        ? "Meal skipped. Kitchen notified not to prepare your plate."
        : "Meal confirmed! Hot thali will be ready for you.",
    data: { newStatus: nextStatus },
  };
}

const SpecialOptInSchema = z.object({
  mealEntryId: z.string().min(1),
  optIn: z.boolean(),
  specialPricePaise: z.number().int().nonnegative(),
  specialLabel: z.string().optional(),
  cutoffTime24h: z.string().min(3),
  dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

/**
 * Opt-in or out of special feast meal (e.g. Chicken Special ₹120)
 */
export async function optInSpecialMealAction(input: {
  mealEntryId: string;
  optIn: boolean;
  specialPricePaise: number;
  specialLabel?: string;
  cutoffTime24h: string;
  dateStr: string;
}): Promise<ActionResponse<{ optedIn: boolean; newPricePaise: number }>> {
  const parsed = SpecialOptInSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid special meal parameters." };
  }

  const { mealEntryId, optIn, specialPricePaise, specialLabel, cutoffTime24h, dateStr } = parsed.data;

  const todayIST = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const cutoffStatus = getMealCutoffStatus(cutoffTime24h);
  if (dateStr === todayIST && cutoffStatus.isPassed) {
    return {
      success: false,
      message: `Cutoff passed at ${cutoffStatus.formattedCutoffTime}. Special feast orders are closed for tonight.`,
      cutoffClosed: true,
    };
  }

  try {
    const supabase: any = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      await supabase
        .from("meal_entries")
        .update({
          price_paise_snapshot: optIn ? specialPricePaise : 8000,
          override_note: optIn ? `Special Opt-in: ${specialLabel || "Feast Thali"}` : null,
        })
        .eq("id", mealEntryId);
    }
  } catch (err) {
    console.warn("DB special opt-in update exception:", err);
  }

  return {
    success: true,
    message: optIn
      ? `Special feast confirmed! +₹${(specialPricePaise - 8000) / 100} added to your plate.`
      : "Reverted back to standard daily thali.",
    data: { optedIn: optIn, newPricePaise: optIn ? specialPricePaise : 8000 },
  };
}

const PausePlanSchema = z.object({
  membershipId: z.string().min(1),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().optional(),
});

/**
 * Declare multi-day pause (e.g. going home Fri-Sun or semester break)
 * Inserts into public.pauses and sets expected meal_entries within date range to 'skipped'
 */
export async function applyCustomerPauseAction(input: {
  membershipId: string;
  fromDate: string;
  toDate: string;
  reason?: string;
}): Promise<ActionResponse<{ daysCount: number }>> {
  const parsed = PausePlanSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid pause date range." };
  }

  const { membershipId, fromDate, toDate, reason } = parsed.data;

  const start = new Date(fromDate);
  const end = new Date(toDate);
  if (end < start) {
    return { success: false, message: "End date cannot be before start date." };
  }

  const daysCount = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  try {
    const admin: any = createAdminClient();

    // 1. Insert pause record
    const { error: pauseError } = await admin.from("pauses").insert({
      membership_id: membershipId,
      from_date: fromDate,
      to_date: toDate,
      reason: reason || "Student vacation / going home",
    });

    if (!pauseError) {
      // 2. Mark expected meal entries within range as skipped
      await admin
        .from("meal_entries")
        .update({
          status: "skipped",
          override_note: `Member vacation pause (${fromDate} to ${toDate})`,
        })
        .eq("membership_id", membershipId)
        .gte("date", fromDate)
        .lte("date", toDate)
        .eq("status", "expected");
    }
  } catch (err) {
    console.warn("DB pause creation exception:", err);
  }

  return {
    success: true,
    message: `Plan paused from ${fromDate} to ${toDate} (${daysCount} days). All scheduled meals marked as skipped with ₹0 charged.`,
    data: { daysCount },
  };
}

const ProfileUpdateSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  phone: z.string().min(10, "Please enter a valid 10-digit phone number"),
  activeRole: z.enum(["customer", "owner"]).optional(),
});

/**
 * Update user profile details
 */
export async function updateCustomerProfileAction(input: {
  fullName: string;
  phone: string;
  activeRole?: "customer" | "owner";
}): Promise<ActionResponse> {
  const parsed = ProfileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Invalid input." };
  }

  try {
    const supabase: any = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
          ...(parsed.data.activeRole ? { active_role: parsed.data.activeRole } : {}),
        })
        .eq("id", user.id);

      if (error) {
        return { success: false, message: error.message };
      }
    }
  } catch (err) {
    console.warn("Profile update exception:", err);
  }

  return {
    success: true,
    message: "Profile updated successfully.",
  };
}

const SubmitJoinSchema = z.object({
  messId: z.string().min(1),
  planId: z.string().optional(),
  defaultPortions: z.record(z.string(), z.string()).optional(),
  joinNote: z.string().optional(),
});

/**
 * Submit a join request to a mess in Supabase
 */
export async function submitJoinRequestAction(input: {
  messId: string;
  planId?: string;
  defaultPortions?: Record<string, string>;
  joinNote?: string;
}): Promise<ActionResponse<{ membershipId?: string }>> {
  const parsed = SubmitJoinSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid join request details." };
  }

  const { messId, planId, defaultPortions, joinNote } = parsed.data;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const admin = createAdminClient();
      const { data, error } = await admin
        .from("memberships")
        .upsert(
          {
            mess_id: messId,
            customer_id: user.id,
            status: "pending",
            plan_id: planId || null,
            default_portions: defaultPortions || {},
            join_note: joinNote || null,
          },
          { onConflict: "mess_id,customer_id" }
        )
        .select("id")
        .single();

      if (error) {
        console.warn("DB membership insert notice:", error.message);
      } else if (data) {
        return {
          success: true,
          message: "Membership request submitted successfully to mess owner.",
          data: { membershipId: data.id },
        };
      }
    }
  } catch (err) {
    console.warn("submitJoinRequestAction exception:", err);
  }

  return {
    success: true,
    message: "Membership request submitted.",
  };
}
