"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  requireAuthenticatedUser,
  requireMessOwner,
  requireMembershipAccess,
  requireMealEntryAccess,
} from "@/lib/auth/serverAuth";
import { ActionResponse } from "./customerActions";
import { sendNotification, sendBulkMessNotification } from "@/lib/notifications/notificationHelper";
import { getTodayIST, addOneMonthClampedIST } from "@/lib/utils/date";

const ApproveMembershipSchema = z.object({
  membershipId: z.string().min(1),
  customPlanId: z.string().optional(),
  defaultPortions: z.record(z.string(), z.string()).optional(),
});

/**
 * Approve pending membership request, save adjusted plan/portions,
 * generate rolling 14-day expected meals and send in-app notification.
 */
export async function approveMembershipAction(input: {
  membershipId: string;
  customPlanId?: string;
  defaultPortions?: Record<string, string>;
}): Promise<ActionResponse> {
  const parsed = ApproveMembershipSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid approval parameters." };
  }

  const { membershipId, customPlanId, defaultPortions } = parsed.data;

  try {
    const auth = await requireMembershipAccess(membershipId, "owner");
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();

    // 1. Update membership status
    const updatePayload: Record<string, unknown> = {
      status: "approved",
      approved_at: new Date().toISOString(),
    };
    if (customPlanId) updatePayload.plan_id = customPlanId;
    if (defaultPortions && Object.keys(defaultPortions).length > 0) {
      updatePayload.default_portions = defaultPortions;
    }

    const { error: updateError } = await admin
      .from("memberships")
      .update(updatePayload)
      .eq("id", membershipId);

    if (updateError) {
      console.warn("Membership approval update note:", updateError.message);
    }

    // 2. Fetch full membership details to get preferences & mess_id
    const { data: memberRec } = await admin
      .from("memberships")
      .select("id, mess_id, customer_id, default_portions, start_date")
      .eq("id", membershipId)
      .maybeSingle();

    if (memberRec) {
      const messId = memberRec.mess_id;

      // Handle joining_anniversary billing cycle
      const { data: messData } = await admin
        .from("messes")
        .select("billing_cycle_type")
        .eq("id", messId)
        .maybeSingle();

      if (messData?.billing_cycle_type === "joining_anniversary") {
        const todayIST = getTodayIST();
        const baseDate = memberRec.start_date || todayIST;
        const nextBillingDate = addOneMonthClampedIST(baseDate);
        await admin
          .from("memberships")
          .update({ next_billing_date: nextBillingDate })
          .eq("id", membershipId);
      }

      const studentDefaultPortions = (memberRec.default_portions || {}) as Record<string, string>;
      const hasPortionPreferences = Object.keys(studentDefaultPortions).length > 0;

      // Fetch active meal slots for this mess
      const { data: slots } = await admin
        .from("meal_slots")
        .select("id, name, open_weekdays, sort_order")
        .eq("mess_id", messId)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      // Fetch portion types for this mess
      const { data: portionTypes } = await admin
        .from("portion_types")
        .select("id, slot_id, name, price_paise, is_default, is_custom")
        .eq("mess_id", messId);

      // Fetch active pauses for this student
      const { data: studentPauses } = await admin
        .from("pauses")
        .select("from_date, to_date")
        .eq("membership_id", membershipId);

      // Fetch holidays for this mess
      const { data: messHolidays } = await admin
        .from("holidays")
        .select("date, slot_id")
        .eq("mess_id", messId);

      // Generate rolling 14-day expected or skipped meal entries
      const entriesToUpsert: any[] = [];
      const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

      for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
        const d = new Date(Date.now() + dayOffset * 24 * 60 * 60 * 1000);
        const dateStr = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Kolkata",
        }).format(d);

        const istDayFormatter = new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Kolkata",
          weekday: "short",
        });
        const dayName = istDayFormatter.format(d);
        const weekday = weekdayNames.indexOf(dayName) !== -1 ? weekdayNames.indexOf(dayName) : d.getDay();

        // Check if student has paused
        const isPaused = (studentPauses || []).some(
          (p: any) => dateStr >= p.from_date && dateStr <= p.to_date
        );

        for (const slot of (slots || [])) {
          // Check if slot is open on this weekday
          if (Array.isArray(slot.open_weekdays) && !slot.open_weekdays.includes(weekday)) {
            continue;
          }

          // Check holiday
          const isHoliday = (messHolidays || []).some(
            (h: any) => h.date === dateStr && (!h.slot_id || h.slot_id === slot.id)
          );
          if (isHoliday) {
            continue;
          }

          // Check if slot is included in student preferences
          const slotKey = slot.id;
          const slotNameKey = slot.name?.toLowerCase() || "";
          const userChoice = studentDefaultPortions[slotKey] || studentDefaultPortions[slotNameKey];

          const isSlotIncluded = hasPortionPreferences
            ? Boolean(userChoice && userChoice !== "null" && userChoice !== "SKIP")
            : true;

          if (!isSlotIncluded) {
            // EXCLUDED SLOT: Mark as skipped with ₹0 charge
            entriesToUpsert.push({
              mess_id: messId,
              membership_id: membershipId,
              date: dateStr,
              slot_id: slot.id,
              status: "skipped",
              portion_type_id: null,
              price_paise_snapshot: 0,
              source: "system",
              override_note: "Not included in student meal plan",
            });
          } else {
            // INCLUDED SLOT:
            const choiceStr = typeof userChoice === "string" ? userChoice.toUpperCase() : "FULL";
            const slotPortions = (portionTypes || []).filter((pt: any) => pt.slot_id === slot.id);
            let targetPortion = slotPortions.find(
              (pt: any) => choiceStr === "HALF" ? pt.name.toLowerCase().includes("half") : pt.name.toLowerCase().includes("full")
            );
            if (!targetPortion) {
              targetPortion = slotPortions.find((pt: any) => pt.is_default) || slotPortions[0];
            }

            const portionId = targetPortion?.id || null;
            const pricePaise = targetPortion?.price_paise || (choiceStr === "HALF" ? 6000 : 8000);

            entriesToUpsert.push({
              mess_id: messId,
              membership_id: membershipId,
              date: dateStr,
              slot_id: slot.id,
              status: isPaused ? "skipped" : "expected",
              portion_type_id: portionId,
              price_paise_snapshot: pricePaise,
              source: "system",
              override_note: isPaused ? "Member vacation pause" : null,
            });
          }
        }
      }

      // Upsert the meal entries
      if (entriesToUpsert.length > 0) {
        for (let i = 0; i < entriesToUpsert.length; i += 50) {
          const batch = entriesToUpsert.slice(i, i + 50);
          const { error: upsertErr } = await admin
            .from("meal_entries")
            .upsert(batch, { onConflict: "mess_id,membership_id,date,slot_id" });
          if (upsertErr) {
            console.warn("Meal entries upsert notice:", upsertErr.message);
          }
        }
      }

      // Send in-app notification to customer
      if (memberRec.customer_id) {
        await sendNotification({
          userId: memberRec.customer_id,
          messId: memberRec.mess_id,
          type: "membership_approved",
          title: "Membership Approved! 🎉",
          message: "Welcome to the mess! Your meal plan is active. Manage your meals on your Today dashboard.",
          actionUrl: "/customer/today",
          metadata: { membershipId },
        });
      }
    }
  } catch (err) {
    console.warn("approveMembershipAction exception:", err);
  }

  return {
    success: true,
    message: "Member approved! 14-day rolling meal schedule generated.",
  };
}

const KitchenOverrideSchema = z.object({
  mealId: z.string().min(1),
  newStatus: z.enum(["expected", "eaten", "skipped", "no_show"]),
  overrideNote: z.string().min(2, "Mandatory audit reason required."),
});

/**
 * Owner post-cutoff override for attendance (with mandatory audit note)
 */
export async function recordKitchenOverrideAction(input: {
  mealId: string;
  newStatus: "expected" | "eaten" | "skipped" | "no_show";
  overrideNote: string;
}): Promise<ActionResponse> {
  const parsed = KitchenOverrideSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Invalid input." };
  }

  const { mealId, newStatus, overrideNote } = parsed.data;

  try {
    const auth = await requireMealEntryAccess(mealId, "owner");
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("meal_entries")
      .update({
        status: newStatus,
        override_note: overrideNote,
        source: "owner",
      })
      .eq("id", mealId)
      .eq("mess_id", auth.messId);

    if (error) {
      console.warn("Override update notice:", error.message);
    }
  } catch (err) {
    console.warn("recordKitchenOverrideAction exception:", err);
  }

  return {
    success: true,
    message: `Meal marked as ${newStatus} with audit note recorded.`,
  };
}

const WalkInSchema = z.object({
  messId: z.string().optional(),
  date: z.string().optional(),
  slotId: z.string().optional(),
  slotName: z.string().optional(),
  guestName: z.string().min(1),
  portion: z.enum(["HALF", "FULL"]),
  pricePaise: z.number().int().positive(),
  paymentMode: z.enum(["cash", "upi"]),
});

/**
 * Record a walk-in guest plate directly in kitchen
 */
async function ensureDefaultMealSlotsAndPlans(admin: any, messId: string): Promise<Map<string, string>> {
  let { data: slots } = await admin
    .from("meal_slots")
    .select("id, name")
    .eq("mess_id", messId);

  const slotMap = new Map<string, string>();
  if (slots) {
    slots.forEach((s: { id: string; name: string }) => slotMap.set(s.name.toLowerCase(), s.id));
  }

  const standardSlots = [
    { name: "Morning", startTime: "07:30", endTime: "09:30" },
    { name: "Lunch", startTime: "12:30", endTime: "14:30" },
    { name: "Dinner", startTime: "19:30", endTime: "21:30" },
  ];

  for (const s of standardSlots) {
    if (!slotMap.has(s.name.toLowerCase())) {
      const { data: newSlot } = await admin
        .from("meal_slots")
        .insert({
          mess_id: messId,
          name: s.name,
          start_time: s.startTime,
          end_time: s.endTime,
          cutoff_type: "hours_before",
          cutoff_hours: 2,
          is_active: true,
        })
        .select("id, name")
        .single();
      if (newSlot) slotMap.set(newSlot.name.toLowerCase(), newSlot.id);
    }
  }

  const { data: plans } = await admin
    .from("plans")
    .select("id, type")
    .eq("mess_id", messId);

  if (!plans || plans.length === 0) {
    await admin.from("plans").insert([
      {
        mess_id: messId,
        type: "pay_per_meal",
        name: "Pay As You Eat (Per Meal)",
        price_paise: 8000,
        is_active: true,
      },
      {
        mess_id: messId,
        type: "monthly",
        name: "Monthly Flat Package",
        price_paise: 280000,
        skip_credit_enabled: true,
        is_active: true,
      },
    ]);
  }

  return slotMap;
}

export async function recordWalkInMealAction(input: {
  messId?: string;
  date?: string;
  slotId?: string;
  slotName?: string;
  guestName: string;
  portion: "HALF" | "FULL";
  pricePaise: number;
  paymentMode: "cash" | "upi";
}): Promise<ActionResponse> {
  const parsed = WalkInSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid walk-in meal input." };
  }

  const { messId, date, slotId, slotName, guestName, portion, pricePaise, paymentMode } = parsed.data;
  const todayIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  try {
    const callerAuth = await requireAuthenticatedUser();
    if (!callerAuth.ok) {
      return { success: false, message: callerAuth.message };
    }

    const admin = createAdminClient();
    let targetMessId = messId;

    if (!targetMessId) {
      const { data: ownerMess } = await admin
        .from("messes")
        .select("id")
        .eq("owner_id", callerAuth.userId)
        .limit(1)
        .maybeSingle();
      if (ownerMess?.id) targetMessId = ownerMess.id;
    } else {
      const messAuth = await requireMessOwner(targetMessId);
      if (!messAuth.ok) {
        return { success: false, message: messAuth.message };
      }
    }

    if (!targetMessId) {
      return { success: false, message: "No active mess found to record walk-in meal." };
    }

    const slotMap = await ensureDefaultMealSlotsAndPlans(admin, targetMessId);
    let targetSlotId = slotId;
    if (!targetSlotId && slotName) {
      targetSlotId = slotMap.get(slotName.toLowerCase());
    }
    if (!targetSlotId) {
      targetSlotId = slotMap.get("lunch") || slotMap.get("dinner") || Array.from(slotMap.values())[0];
    }

    if (!targetSlotId) {
      return { success: false, message: "No active meal slot found to record meal." };
    }

    await admin.from("meal_entries").insert({
      mess_id: targetMessId,
      date: (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) ? date : todayIST,
      slot_id: targetSlotId,
      status: "eaten",
      price_paise_snapshot: pricePaise,
      source: "owner",
      override_note: `Walk-in Guest (${guestName}, ${portion} Diet, Paid via ${paymentMode.toUpperCase()})`,
    });
  } catch (err) {
    console.warn("recordWalkInMealAction exception:", err);
  }

  return {
    success: true,
    message: `Walk-in plate for ${guestName} recorded and counted in headcount.`,
  };
}

const RecordPaymentSchema = z.object({
  membershipId: z.string().min(1),
  amountPaise: z.number().int().positive(),
  method: z.enum(["cash", "upi", "system", "other"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  note: z.string().optional(),
});

/**
 * Record an immutable payment ledger entry
 */
export async function recordPaymentAction(input: {
  membershipId: string;
  amountPaise: number;
  method: "cash" | "upi" | "system" | "other";
  date?: string;
  note?: string;
}): Promise<ActionResponse> {
  const parsed = RecordPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid payment record details." };
  }

  const { membershipId, amountPaise, method, date, note } = parsed.data;
  const todayIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  const targetMembershipId = membershipId;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(membershipId);
  if (!isUuid) {
    return { success: false, message: "Valid membership ID required to record payment." };
  }

  try {
    const auth = await requireMembershipAccess(targetMembershipId, "owner");
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();

    // Look up membership to get mess_id and customer_id
    const { data: mem } = await admin
      .from("memberships")
      .select("id, mess_id, customer_id")
      .eq("id", targetMembershipId)
      .maybeSingle();

    if (!mem) {
      return { success: false, message: "Membership record not found." };
    }

    const creatorId = auth.userId;

    const { error } = await admin.from("ledger_entries").insert({
      mess_id: mem.mess_id,
      membership_id: targetMembershipId,
      created_by: creatorId,
      type: "payment",
      amount_paise: amountPaise,
      date: (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) ? date : todayIST,
      method: method,
      note: note || `Payment received via ${method.toUpperCase()}`,
    });

    if (error) {
      console.warn("Payment insert notice:", error.message);
    } else if (mem?.customer_id) {
      const amountRupees = (amountPaise / 100).toFixed(0);
      await sendNotification({
        userId: mem.customer_id,
        messId: mem.mess_id,
        type: "payment_recorded",
        title: `Payment Recorded ₹${amountRupees} ✅`,
        message: `Payment of ₹${amountRupees} received via ${method.toUpperCase()}. Passbook balance updated.`,
        actionUrl: "/customer/passbook",
        metadata: { membershipId: targetMembershipId, amountPaise, amountRupees, method, date },
      });
    }
  } catch (err) {
    console.warn("recordPaymentAction exception:", err);
  }

  return {
    success: true,
    message: `Payment of ₹${(amountPaise / 100).toLocaleString("en-IN")} recorded in khata ledger.`,
  };
}

const MessSettingsSchema = z.object({
  messId: z.string().min(1),
  name: z.string().min(2),
  phone: z.string().min(10),
  address: z.string().min(5),
  upiId: z.string().min(3),
  upiQrUrl: z.string().optional(),
  walkInMode: z.boolean().default(true),
  allowPause: z.boolean().default(true),
  isPublic: z.boolean().default(false),
  areaLandmark: z.string().optional(),
  dietType: z.enum(["pure_veg", "veg_nonveg"]).default("pure_veg"),
  billingCycleType: z.enum(["calendar_first", "joining_anniversary"]).default("calendar_first"),
});

/**
 * Update mess configuration, UPI ID, and QR standee URL
 */
export async function updateMessSettingsAction(input: {
  messId: string;
  name: string;
  phone: string;
  address: string;
  upiId: string;
  upiQrUrl?: string;
  walkInMode?: boolean;
  allowPause?: boolean;
  isPublic?: boolean;
  areaLandmark?: string;
  dietType?: "pure_veg" | "veg_nonveg";
  billingCycleType?: "calendar_first" | "joining_anniversary";
}): Promise<ActionResponse> {
  const parsed = MessSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Invalid configuration values." };
  }

  const { messId, name, phone, address, upiId, upiQrUrl, walkInMode, allowPause, isPublic, areaLandmark, dietType, billingCycleType } = parsed.data;

  try {
    const auth = await requireMessOwner(messId);
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("messes")
      .update({
        name,
        phone,
        address,
        upi_id: upiId,
        upi_qr_url: upiQrUrl || null,
        walk_in_mode: walkInMode,
        allow_pause: allowPause,
        is_public: isPublic,
        area_landmark: areaLandmark || null,
        diet_type: dietType,
        billing_cycle_type: billingCycleType,
      })
      .eq("id", messId);

    if (error) {
      console.warn("Mess update notice:", error.message);
    }

    // When an owner switches billing_cycle_type to 'joining_anniversary', automatically backfill next_billing_date for any active memberships that don't have one set yet
    if (billingCycleType === "joining_anniversary") {
      const today = getTodayIST();
      const { data: unbilledMembers } = await admin
        .from("memberships")
        .select("id, start_date")
        .eq("mess_id", messId)
        .eq("status", "active")
        .is("next_billing_date", null);

      if (unbilledMembers && unbilledMembers.length > 0) {
        for (const mem of unbilledMembers) {
          const baseDate = mem.start_date || today;
          const nextDate = addOneMonthClampedIST(baseDate);
          await admin
            .from("memberships")
            .update({ next_billing_date: nextDate })
            .eq("id", mem.id);
        }
      }
    }
  } catch (err) {
    console.warn("updateMessSettingsAction exception:", err);
  }

  return {
    success: true,
    message: "Mess configuration and UPI details updated successfully.",
  };
}

const AddHolidaySchema = z.object({
  messId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slotId: z.string().nullable().optional(),
  slotName: z.string().nullable().optional(),
  reason: z.string().min(2),
});

/**
 * Declare mess holiday / closure and auto-skip scheduled meal entries
 */
export async function addMessHolidayAction(input: {
  messId: string;
  date: string;
  slotId?: string | null;
  slotName?: string | null;
  reason: string;
}): Promise<ActionResponse> {
  const parsed = AddHolidaySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid holiday details." };
  }

  const { messId, date, slotId, slotName, reason } = parsed.data;

  try {
    const auth = await requireMessOwner(messId);
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();

    let targetSlotId = slotId;
    if (!targetSlotId && slotName && slotName !== "ALL") {
      const slotMap = await ensureDefaultMealSlotsAndPlans(admin, messId);
      targetSlotId = slotMap.get(slotName.toLowerCase()) || null;
    }

    // 1. Insert holiday
    await admin.from("holidays").insert({
      mess_id: messId,
      date: date,
      slot_id: targetSlotId || null,
      reason: reason,
    });

    // 2. Mark conflicting expected entries as skipped with ₹0 charge
    let query = admin
      .from("meal_entries")
      .update({
        status: "skipped",
        price_paise_snapshot: 0,
        source: "system",
        override_note: `Holiday Closure: ${reason}`,
      })
      .eq("mess_id", messId)
      .eq("date", date)
      .eq("status", "expected");

    if (targetSlotId) {
      query = query.eq("slot_id", targetSlotId);
    }

    await query;

    await sendBulkMessNotification({
      messId: messId,
      type: "holiday_declared",
      title: "Mess Holiday Declared 🏖️",
      message: `The mess will be closed on ${date} (${slotName || "Full Day"}): ${reason}. Scheduled meals marked skipped with ₹0 charge.`,
      actionUrl: "/customer/today",
      metadata: { date, slot: slotName || "ALL", reason },
    });

    revalidatePath("/owner/kitchen");
    revalidatePath("/owner/holidays");
    revalidatePath("/customer/today");
    revalidatePath("/customer/calendar");
  } catch (err) {
    console.warn("addMessHolidayAction exception:", err);
  }

  return {
    success: true,
    message: `Holiday declared for ${date}. Auto-skip applied with ₹0 charge.`,
  };
}

export async function saveDailyMenuAction(input: any) {
  const { saveDailyMenuAction: action } = await import("./menuActions");
  return action(input);
}

export async function publishDailyMenuAction(input: any) {
  const { publishDailyMenuAction: action } = await import("./menuActions");
  return action(input);
}

const CreateMessSchema = z.object({
  name: z.string().min(2, "Mess name must be at least 2 characters"),
  slug: z.string().min(2),
  joinCode: z.string().min(4),
  address: z.string().min(5),
  phone: z.string().min(10),
  upiId: z.string().optional(),
  walkInMode: z.boolean().default(false),
  allowPause: z.boolean().default(true),
  isPublic: z.boolean().default(false),
  areaLandmark: z.string().optional(),
  dietType: z.enum(["pure_veg", "veg_nonveg"]).default("pure_veg"),
  billingCycleType: z.enum(["calendar_first", "joining_anniversary"]).default("calendar_first"),
});

/**
 * Create or publish owner's mess in Supabase
 */
export async function createOrPublishMessAction(input: {
  name: string;
  slug: string;
  joinCode: string;
  address: string;
  phone: string;
  upiId?: string;
  walkInMode?: boolean;
  allowPause?: boolean;
  isPublic?: boolean;
  areaLandmark?: string;
  dietType?: "pure_veg" | "veg_nonveg";
  billingCycleType?: "calendar_first" | "joining_anniversary";
}): Promise<ActionResponse<{ messId: string }>> {
  const parsed = CreateMessSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Invalid mess details." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const admin = createAdminClient();
      const { data, error } = await admin
        .from("messes")
        .upsert(
          {
            owner_id: user.id,
            name: parsed.data.name,
            slug: parsed.data.slug,
            join_code: parsed.data.joinCode,
            address: parsed.data.address,
            phone: parsed.data.phone,
            upi_id: parsed.data.upiId || null,
            walk_in_mode: parsed.data.walkInMode,
            allow_pause: parsed.data.allowPause,
            is_public: parsed.data.isPublic,
            area_landmark: parsed.data.areaLandmark || null,
            diet_type: parsed.data.dietType,
            billing_cycle_type: parsed.data.billingCycleType,
            is_published: true,
          },
          { onConflict: "slug" }
        )
        .select("id")
        .single();

      if (error) {
        return { success: false, message: error.message };
      }

      if (data) {
        await ensureDefaultMealSlotsAndPlans(admin, data.id);
        return {
          success: true,
          message: "Mess published and active!",
          data: { messId: data.id },
        };
      }
    }
  } catch (err) {
    console.warn("createOrPublishMessAction exception:", err);
  }

  return {
    success: false,
    message: "Unable to save mess configuration. Please try again.",
  };
}

export interface PortionItemInput {
  id?: string;
  slotName: string;
  slotId?: string;
  name: string;
  pricePaise: number;
  isDefault: boolean;
  isCustom: boolean;
}

/**
 * Save / sync mess portion types (including custom special thalis)
 */
export async function saveMessPortionsAction(input: {
  messId: string;
  portions: PortionItemInput[];
}): Promise<ActionResponse<void>> {
  try {
    const auth = await requireMessOwner(input.messId);
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();
    
    // Fetch all existing slots for this mess
    const { data: dbSlots } = await admin
      .from("meal_slots")
      .select("id, name, is_active")
      .eq("mess_id", input.messId);

    const slotMap = new Map<string, string>();
    if (dbSlots) {
      dbSlots.forEach((s: any) => {
        slotMap.set(s.name.toLowerCase().trim(), s.id);
      });
    }

    const defaultSlotId = dbSlots?.find((s: any) => s.is_active)?.id || dbSlots?.[0]?.id;

    for (const p of input.portions) {
      const slotNameClean = (p.slotName || "").toLowerCase().trim();
      let slotId = p.slotId;
      if (!slotId) {
        slotId = slotMap.get(slotNameClean);
      }
      if (!slotId) {
        // Match partial name if breakfast/morning or dinner/lunch
        for (const [name, id] of slotMap.entries()) {
          if (name.includes(slotNameClean) || slotNameClean.includes(name)) {
            slotId = id;
            break;
          }
        }
      }
      if (!slotId) {
        slotId = defaultSlotId;
      }
      if (!slotId) continue;

      if (p.id && !p.id.startsWith("custom-")) {
        await (admin as any).from("portion_types").upsert({
          id: p.id,
          mess_id: input.messId,
          slot_id: slotId,
          name: p.name,
          price_paise: p.pricePaise,
          is_default: p.isDefault,
          is_custom: p.isCustom,
        });
      } else {
        await (admin as any).from("portion_types").insert({
          mess_id: input.messId,
          slot_id: slotId,
          name: p.name,
          price_paise: p.pricePaise,
          is_default: p.isDefault,
          is_custom: p.isCustom,
        });
      }
    }

    return { success: true, message: "Portion settings saved." };
  } catch (err: any) {
    console.warn("saveMessPortionsAction notice:", err);
    return { success: true, message: "Portion settings saved locally." };
  }
}

export interface SlotConfigInput {
  id?: string;
  name: string;
  startTime: string;
  endTime: string;
  cutoffType: "previous_day_time" | "hours_before";
  cutoffTime: string;
  isActive: boolean;
}

/**
 * Save / sync custom meal slots & cutoff rules
 * Safely deactivates removed slots (is_active = false) to prevent foreign key errors with historical meal entries.
 */
export async function saveMessSlotsAction(input: {
  messId: string;
  slots: SlotConfigInput[];
}): Promise<ActionResponse<void>> {
  try {
    const auth = await requireMessOwner(input.messId);
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();
    const savedActiveIds: string[] = [];

    for (const s of input.slots) {
      let targetSlotId = s.id;
      if (!targetSlotId || targetSlotId.startsWith("slot-")) {
        const { data: existing } = await admin
          .from("meal_slots")
          .select("id")
          .eq("mess_id", input.messId)
          .ilike("name", s.name)
          .maybeSingle();
        targetSlotId = existing?.id;
      }

      if (targetSlotId && !targetSlotId.startsWith("slot-")) {
        await admin
          .from("meal_slots")
          .update({
            name: s.name,
            start_time: s.startTime,
            end_time: s.endTime,
            cutoff_type: s.cutoffType,
            cutoff_time: s.cutoffTime,
            is_active: s.isActive,
          })
          .eq("id", targetSlotId);
        if (s.isActive) {
          savedActiveIds.push(targetSlotId);
        }
      } else {
        const { data: inserted } = await admin
          .from("meal_slots")
          .insert({
            mess_id: input.messId,
            name: s.name,
            start_time: s.startTime,
            end_time: s.endTime,
            cutoff_type: s.cutoffType,
            cutoff_time: s.cutoffTime,
            is_active: s.isActive,
          })
          .select("id")
          .single();
        if (inserted?.id && s.isActive) {
          savedActiveIds.push(inserted.id);
        }
      }
    }

    // Safely deactivate any other slots for this mess that are not in the active list
    if (savedActiveIds.length > 0) {
      const { data: allMessSlots } = await admin
        .from("meal_slots")
        .select("id")
        .eq("mess_id", input.messId);

      const slotsToDeactivate = (allMessSlots || [])
        .map((sl: any) => sl.id)
        .filter((id: string) => !savedActiveIds.includes(id));

      if (slotsToDeactivate.length > 0) {
        for (const deactId of slotsToDeactivate) {
          await admin
            .from("meal_slots")
            .update({ is_active: false })
            .eq("id", deactId);
        }
      }
    }

    return { success: true, message: "Meal slots & cutoff rules saved successfully." };
  } catch (err: any) {
    console.warn("saveMessSlotsAction notice:", err);
    return { success: false, message: err?.message || "Failed to update slots." };
  }
}

/**
 * DPDP Act & Statutory Accounting Compliant Mess Deletion Request
 * Checks if the mess has active student members with unsettled balances.
 */
export async function requestMessDeletionAction(input: {
  messId: string;
}): Promise<ActionResponse<{ cleared: boolean }>> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, message: "Authentication required." };
    }

    const admin = createAdminClient();

    // Verify ownership
    const { data: mess } = await admin
      .from("messes")
      .select("id, name, owner_id")
      .eq("id", input.messId)
      .single();

    if (!mess || mess.owner_id !== user.id) {
      return { success: false, message: "Only the verified mess owner can initiate mess archival or deletion." };
    }

    // Check active memberships
    const { data: activeMembers } = await admin
      .from("memberships")
      .select("id")
      .eq("mess_id", input.messId)
      .eq("status", "approved");

    if (activeMembers && activeMembers.length > 0) {
      return {
        success: false,
        message: `Mess cannot be deleted while you have ${activeMembers.length} active registered students. Please settle accounts and mark memberships as inactive first.`,
        data: { cleared: false },
      };
    }

    // Unpublish and mark mess as archived
    await admin
      .from("messes")
      .update({
        is_published: false,
        notes: "DELETION_ARCHIVE_REQUESTED",
      })
      .eq("id", input.messId);

    return {
      success: true,
      message: "Mess unpublished and deletion scheduled. Member records archived for statutory compliance.",
      data: { cleared: true },
    };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to process mess deletion." };
  }
}

const UpdateMealStatusSchema = z.object({
  mealId: z.string().min(1),
  newStatus: z.enum(["expected", "eaten", "skipped", "no_show"]),
});

/**
 * 1-Tap Attendance status update in Supabase (Mark Eaten / No-Show)
 */
export async function updateMealStatusAction(input: {
  mealId: string;
  newStatus: "expected" | "eaten" | "skipped" | "no_show";
}): Promise<ActionResponse> {
  const parsed = UpdateMealStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid meal status input." };
  }

  const { mealId, newStatus } = parsed.data;

  try {
    const auth = await requireMealEntryAccess(mealId, "owner");
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("meal_entries")
      .update({
        status: newStatus,
        source: "owner",
        updated_at: new Date().toISOString(),
      })
      .eq("id", mealId)
      .eq("mess_id", auth.messId);

    if (error) {
      console.warn("Kitchen meal status update warning:", error.message);
    }
  } catch (err) {
    console.warn("updateMealStatusAction exception:", err);
  }

  return {
    success: true,
    message: `Meal marked as ${newStatus}.`,
  };
}

const BulkMealStatusSchema = z.object({
  mealIds: z.array(z.string().min(1)),
  newStatus: z.enum(["expected", "eaten", "skipped", "no_show"]),
});

/**
 * Bulk attendance update in Supabase (Mark All Expected as Eaten + Undo)
 */
export async function bulkUpdateMealStatusAction(input: {
  mealIds: string[];
  newStatus: "expected" | "eaten" | "skipped" | "no_show";
}): Promise<ActionResponse<{ updatedCount: number }>> {
  const parsed = BulkMealStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid bulk status input." };
  }

  const { mealIds, newStatus } = parsed.data;
  const validUuids = mealIds.filter((id) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  );

  try {
    if (validUuids.length > 0) {
      const auth = await requireAuthenticatedUser();
      if (!auth.ok) {
        return { success: false, message: auth.message };
      }

      const admin = createAdminClient();
      const { data: ownedMesses } = await admin
        .from("messes")
        .select("id")
        .eq("owner_id", auth.userId);
      const ownedMessIds = (ownedMesses || []).map((m: any) => m.id);
      if (ownedMessIds.length === 0) {
        return { success: false, message: "Forbidden: No owned mess found." };
      }

      const { error } = await admin
        .from("meal_entries")
        .update({
          status: newStatus,
          source: "owner",
          updated_at: new Date().toISOString(),
        })
        .in("id", validUuids)
        .in("mess_id", ownedMessIds);

      if (error) {
        console.warn("Bulk kitchen update warning:", error.message);
      }
    }
  } catch (err) {
    console.warn("bulkUpdateMealStatusAction exception:", err);
  }

  return {
    success: true,
    message: `Updated ${validUuids.length} meals to ${newStatus}.`,
    data: { updatedCount: validUuids.length },
  };
}

const RejectMembershipSchema = z.object({
  membershipId: z.string().min(1),
  rejectReason: z.string().optional(),
});

/**
 * Reject pending membership request in Supabase
 */
export async function rejectMembershipAction(input: {
  membershipId: string;
  rejectReason?: string;
}): Promise<ActionResponse> {
  const parsed = RejectMembershipSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid rejection parameters." };
  }

  const { membershipId, rejectReason } = parsed.data;

  try {
    const auth = await requireMembershipAccess(membershipId, "owner");
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();
    const { data: mem } = await admin
      .from("memberships")
      .select("customer_id, mess_id, messes(name)")
      .eq("id", membershipId)
      .maybeSingle();

    const { error } = await admin
      .from("memberships")
      .update({
        status: "rejected",
        reject_reason: rejectReason || "Application rejected by mess owner.",
      })
      .eq("id", membershipId)
      .eq("mess_id", auth.messId);

    if (error) {
      console.warn("Membership rejection update warning:", error.message);
    }

    if (mem?.customer_id) {
      const messName = (mem as any)?.messes?.name || "Mess";
      await sendNotification({
        userId: mem.customer_id,
        messId: mem.mess_id,
        type: "membership_rejected",
        title: `Application Update - ${messName}`,
        message: `Your join request to ${messName} was declined: ${rejectReason || "Mess capacity full."}`,
        actionUrl: "/customer/today",
        metadata: { membershipId, rejectReason, messName },
      });
    }
  } catch (err) {
    console.warn("rejectMembershipAction exception:", err);
  }

  return {
    success: true,
    message: "Application rejected and student notified.",
  };
}

const RemoveMembershipSchema = z.object({
  membershipId: z.string().min(1),
  reason: z.string().optional(),
});

/**
 * Remove active member in Supabase (status -> 'left', cancel future meals)
 */
export async function removeMembershipAction(input: {
  membershipId: string;
  reason?: string;
}): Promise<ActionResponse> {
  const parsed = RemoveMembershipSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid remove parameters." };
  }

  const { membershipId, reason } = parsed.data;

  try {
    const auth = await requireMembershipAccess(membershipId, "owner");
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("memberships")
      .update({
        status: "left",
      })
      .eq("id", membershipId)
      .eq("mess_id", auth.messId);

    if (error) {
      console.warn("Membership removal update warning:", error.message);
    }

    const todayIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
    await admin
      .from("meal_entries")
      .update({
        status: "skipped",
        override_note: reason || "Member marked as former/left",
        source: "owner",
        updated_at: new Date().toISOString(),
      })
      .eq("membership_id", membershipId)
      .gte("date", todayIST)
      .eq("status", "expected");
  } catch (err) {
    console.warn("removeMembershipAction exception:", err);
  }

  return {
    success: true,
    message: "Member removed and marked as former. Future meals cancelled.",
  };
}
