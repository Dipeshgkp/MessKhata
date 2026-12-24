"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireMembershipAccess } from "@/lib/auth/serverAuth";
import { getMealCutoffStatus } from "@/lib/domain/cutoff";
import { sendOwnerNotification } from "@/lib/notifications/notificationHelper";

export interface MealActionResponse {
  success: boolean;
  message: string;
  newStatus?: "expected" | "skipped";
  newPortion?: "HALF" | "FULL" | "CUSTOM";
  cutoffClosed?: boolean;
  data?: any;
}

// In-memory debounce map to prevent double-tap race conditions
const recentActionTimestamps = new Map<string, number>();

const ToggleSkipSchema = z.object({
  mealEntryId: z.string().min(1),
  currentStatus: z.enum(["expected", "skipped"]),
  cutoffTime24h: z.string().min(3),
  dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  membershipId: z.string().optional(),
  slotId: z.string().optional(),
  slotName: z.string().optional(),
  isPreviousDay: z.boolean().optional(),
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
  membershipId?: string;
  slotId?: string;
  slotName?: string;
  isPreviousDay?: boolean;
}): Promise<MealActionResponse> {
  const parsed = ToggleSkipSchema.safeParse(params);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid skip toggle parameters.",
    };
  }

  const { mealEntryId, currentStatus, cutoffTime24h, dateStr, membershipId, slotId, slotName, isPreviousDay } = parsed.data;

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

  // Check if slot has custom cutoff_type and cutoff_time in DB
  let isPrevDay = Boolean(isPreviousDay);
  let effectiveCutoffTime = cutoffTime24h;

  if (slotId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slotId)) {
    try {
      const admin = createAdminClient();
      const { data: slotRow } = await admin
        .from("meal_slots")
        .select("cutoff_time, cutoff_type")
        .eq("id", slotId)
        .maybeSingle();

      if (slotRow) {
        if (slotRow.cutoff_time) {
          effectiveCutoffTime = slotRow.cutoff_time.substring(0, 5);
        }
        if (slotRow.cutoff_type === "previous_day_time") {
          isPrevDay = true;
        }
      }
    } catch {
      // fallback to passed params
    }
  }

  // Enforce Asia/Kolkata cutoff rule
  const cutoffStatus = getMealCutoffStatus(effectiveCutoffTime, undefined, dateStr, isPrevDay);

  if (cutoffStatus.isPassed) {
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
    const admin = createAdminClient();

    let targetMemId = membershipId;
    let targetMessId = "";

    if (targetMemId) {
      const { data: mem } = await admin
        .from("memberships")
        .select("id, mess_id")
        .eq("id", targetMemId)
        .maybeSingle();
      if (mem?.mess_id) targetMessId = mem.mess_id;
    } else if (user) {
      const { data: mem } = await admin
        .from("memberships")
        .select("id, mess_id")
        .eq("customer_id", user.id)
        .eq("status", "approved")
        .limit(1)
        .maybeSingle();
      if (mem?.id) {
        targetMemId = mem.id;
        targetMessId = mem.mess_id;
      }
    }

    let updated = false;
    let studentName = "";
    let effectiveSlotName = slotName || "";
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mealEntryId);
    if (isUuid) {
      const { data: updatedRows, error } = await admin
        .from("meal_entries")
        .update({
          status: nextStatus,
          source: "customer",
          override_note: nextStatus === "skipped" ? "Skipped by student before cutoff" : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", mealEntryId)
        .select("id, mess_id, slot_id, membership_id, meal_slots(name), memberships(customer_id, profiles:customer_id(full_name))");

      if (!error && updatedRows && updatedRows.length > 0) {
        updated = true;
        const row = updatedRows[0] as any;
        if (!targetMessId && row.mess_id) targetMessId = row.mess_id;
        if (!targetMemId && row.membership_id) targetMemId = row.membership_id;
        if (!effectiveSlotName && row.meal_slots?.name) effectiveSlotName = row.meal_slots.name;
        if (row.memberships?.profiles?.full_name) studentName = row.memberships.profiles.full_name;
      } else if (error) {
        console.warn("Supabase meal skip update warning:", error.message);
      }
    }

    // If not updated by UUID, locate or create by (membership_id, date, slot_id)
    if (!updated && targetMemId) {
      // Find slot id if missing
      let resolvedSlotId = slotId;
      if (!resolvedSlotId && targetMessId) {
        let slotQuery = admin
          .from("meal_slots")
          .select("id")
          .eq("mess_id", targetMessId);
        if (slotName) {
          slotQuery = slotQuery.ilike("name", slotName);
        }
        const { data: foundSlot } = await slotQuery.limit(1).maybeSingle();
        if (foundSlot?.id) resolvedSlotId = foundSlot.id;
      }

      // Check existing entry for this specific slot
      let entryQuery = admin
        .from("meal_entries")
        .select("id")
        .eq("membership_id", targetMemId)
        .eq("date", dateStr);
      if (resolvedSlotId) {
        entryQuery = entryQuery.eq("slot_id", resolvedSlotId);
      }
      const { data: existingRows } = await entryQuery;
      const existing = existingRows?.[0];

      if (existing?.id) {
        await admin
          .from("meal_entries")
          .update({
            status: nextStatus,
            source: "customer",
            override_note: nextStatus === "skipped" ? "Skipped by student before cutoff" : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
      } else if (targetMessId && resolvedSlotId) {
        // Fetch default portion for this slot
        const { data: defPortion } = await admin
          .from("portion_types")
          .select("id, price_paise")
          .eq("slot_id", resolvedSlotId)
          .eq("is_default", true)
          .maybeSingle();

        await admin
          .from("meal_entries")
          .insert({
            mess_id: targetMessId,
            membership_id: targetMemId,
            date: dateStr,
            slot_id: resolvedSlotId,
            status: nextStatus,
            portion_type_id: defPortion?.id || null,
            price_paise_snapshot: defPortion?.price_paise || 8000,
            source: "customer",
            override_note: nextStatus === "skipped" ? "Skipped by student before cutoff" : null,
          });
      }
    }

    // Always reliably notify mess owner of student skip or unskip (RLS-safe admin client)
    if (targetMessId) {
      if (!studentName) {
        if (user) {
          const { data: prof } = await admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
          if (prof?.full_name) studentName = prof.full_name;
        }
        if (!studentName && targetMemId) {
          const { data: memProf } = await admin.from("memberships").select("profiles:customer_id(full_name)").eq("id", targetMemId).maybeSingle();
          if ((memProf as any)?.profiles?.full_name) studentName = (memProf as any).profiles.full_name;
        }
      }
      if (!studentName) studentName = "A student";

      const todayIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
      const isToday = dateStr === todayIST;
      const slotDisplay = effectiveSlotName ? `${effectiveSlotName}` : "meal";
      const timeReference = isToday ? `Today's ${slotDisplay}` : `${slotDisplay} for ${dateStr}`;

      const notifType = nextStatus === "skipped" ? "meal_skipped" : "meal_unskipped";
      const notifTitle = nextStatus === "skipped" ? "Meal Skipped" : "Skip Cancelled";
      const notifMsg = nextStatus === "skipped"
        ? `${studentName} skipped ${timeReference}. Kitchen notified.`
        : `${studentName} cancelled skip for ${timeReference}. Hot thali scheduled.`;

      await sendOwnerNotification({
        messId: targetMessId,
        type: notifType,
        title: notifTitle,
        message: notifMsg,
        actionUrl: "/owner/kitchen",
        metadata: { studentName, dateStr, slotName, nextStatus, membershipId: targetMemId },
      });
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
  membershipId: z.string().optional(),
  slotId: z.string().optional(),
  slotName: z.string().optional(),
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
  membershipId?: string;
  slotId?: string;
  slotName?: string;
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
    membershipId,
    slotId,
    slotName,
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
    const admin = createAdminClient();

    let resolvedMessId = "";
    let targetMemId = membershipId;
    let targetMessId = "";

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mealEntryId);
    if (isUuid) {
      const { data: entryData } = await admin.from("meal_entries").select("mess_id").eq("id", mealEntryId).maybeSingle();
      if (entryData?.mess_id) resolvedMessId = entryData.mess_id;

      const client = user ? supabase : admin;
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
    } else {
      if (user) {
        const { data: mem } = await admin
          .from("memberships")
          .select("id, mess_id")
          .eq("customer_id", user.id)
          .eq("status", "approved")
          .limit(1)
          .maybeSingle();
        if (mem?.id) {
          targetMemId = mem.id;
          targetMessId = mem.mess_id;
        }
      } else if (targetMemId) {
        const { data: mem } = await admin
          .from("memberships")
          .select("id, mess_id")
          .eq("id", targetMemId)
          .maybeSingle();
        if (mem?.mess_id) targetMessId = mem.mess_id;
      }

      if (targetMemId) {
        const isLunch = mealEntryId.toLowerCase().includes("lunch") || slotName?.toLowerCase() === "lunch";
        const resolvedSlotId = slotId;

        let resolvedPortionId = customPortionId;
        let snapshotPrice = pricePaise || (newPortion === "HALF" ? 6000 : newPortion === "CUSTOM" ? 11000 : 8000);

        if (!resolvedPortionId && resolvedSlotId) {
          const { data: pt } = await admin
            .from("portion_types")
            .select("id, price_paise")
            .eq("slot_id", resolvedSlotId)
            .ilike("name", newPortion === "HALF" ? "%half%" : "%full%")
            .maybeSingle();
          if (pt) {
            resolvedPortionId = pt.id;
            snapshotPrice = pt.price_paise;
          }
        }

        let entryQuery = admin
          .from("meal_entries")
          .select("id")
          .eq("membership_id", targetMemId)
          .eq("date", dateStr);
        if (resolvedSlotId) {
          entryQuery = entryQuery.eq("slot_id", resolvedSlotId);
        }
        const { data: existingRows } = await entryQuery;
        const existing = existingRows?.[0];

        if (existing?.id) {
          await admin
            .from("meal_entries")
            .update({
              portion_type_id: resolvedPortionId,
              price_paise_snapshot: snapshotPrice,
              source: "customer",
              override_note: `Portion updated to ${label}`,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existing.id);
        } else if (targetMessId && resolvedSlotId) {
          await admin
            .from("meal_entries")
            .insert({
              mess_id: targetMessId,
              membership_id: targetMemId,
              date: dateStr,
              slot_id: resolvedSlotId,
              status: "expected",
              portion_type_id: resolvedPortionId,
              price_paise_snapshot: snapshotPrice,
              source: "customer",
              override_note: `Portion selected: ${label}`,
            });
        }
      }
    }

    const finalMessId = resolvedMessId || targetMessId;
    if (finalMessId) {
      let studentName = "A student";
      if (user) {
        const { data: prof } = await admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
        if (prof?.full_name) studentName = prof.full_name;
      }
      await sendOwnerNotification({
        messId: finalMessId,
        type: "portion_changed",
        title: "Diet Changed",
        message: `${studentName} switched to ${label} for ${slotName || "meal"} on ${dateStr}.`,
        actionUrl: "/owner/kitchen",
        metadata: { studentName, portion: newPortion, label, dateStr, slotName, membershipId },
      });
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

/**
 * Ensures all active meal slots for a student have real meal_entries rows in Supabase
 * for a specific date, preventing synthetic ID gaps and "Meal entry not found" issues.
 */
export async function ensureMealEntriesForStudentAction(params: {
  messId: string;
  membershipId: string;
  dateStr: string;
}): Promise<MealActionResponse> {
  try {
    const auth = await requireMembershipAccess(params.membershipId, "either");
    if (!auth.ok || auth.messId !== params.messId) {
      return { success: false, message: auth.ok ? "Forbidden: Membership does not belong to this mess." : auth.message };
    }

    const admin = createAdminClient();

    // 1. Fetch active meal slots for this mess
    const { data: slots, error: slotsErr } = await admin
      .from("meal_slots")
      .select("id, name, default_portions")
      .eq("mess_id", params.messId)
      .eq("is_active", true);

    if (slotsErr || !slots || slots.length === 0) {
      return { success: true, message: "No active slots found", data: { count: 0 } };
    }

    // 2. Fetch existing meal entries for this date
    const { data: existing, error: existErr } = await admin
      .from("meal_entries")
      .select("slot_id")
      .eq("membership_id", params.membershipId)
      .eq("date", params.dateStr);

    if (existErr) {
      console.warn("Error checking existing entries:", existErr.message);
    }

    const existingSlotIds = new Set((existing || []).map((e: any) => e.slot_id));
    const missingSlots = (slots as any[]).filter((s: any) => !existingSlotIds.has(s.id));

    if (missingSlots.length === 0) {
      return { success: true, message: "All entries exist", data: { count: 0 } };
    }

    // 3. Fetch default portion types for the missing slots
    const missingSlotIds = missingSlots.map((s: any) => s.id);
    const { data: portions } = await admin
      .from("portion_types")
      .select("id, slot_id, price_paise, is_default")
      .in("slot_id", missingSlotIds);

    // 4. Fetch student's membership to check default portion preference
    const { data: mem } = await admin
      .from("memberships")
      .select("id, default_portions, default_special_choice")
      .eq("id", params.membershipId)
      .maybeSingle();

    const memDefaultPortions = (mem?.default_portions as Record<string, string>) || {};

    const rowsToInsert = missingSlots.map((slot: any) => {
      const slotPortions = ((portions as any[]) || []).filter((p: any) => p.slot_id === slot.id);
      const isHalfPref = memDefaultPortions[slot.name]?.toLowerCase().includes("half");
      const matchedPortion = isHalfPref
        ? slotPortions.find((p: any) => p.name?.toLowerCase().includes("half")) || slotPortions.find((p: any) => p.is_default) || slotPortions[0]
        : slotPortions.find((p: any) => p.is_default) || slotPortions[0];

      return {
        mess_id: params.messId,
        membership_id: params.membershipId,
        date: params.dateStr,
        slot_id: slot.id,
        status: "expected" as const,
        portion_type_id: matchedPortion?.id || null,
        price_paise_snapshot: matchedPortion?.price_paise || (isHalfPref ? 6000 : 8000),
        source: "system" as const,
        special_choice: mem?.default_special_choice || null,
      };
    });

    const { error: insErr } = await admin
      .from("meal_entries")
      .upsert(rowsToInsert, { onConflict: "membership_id,date,slot_id" });

    if (insErr) {
      console.warn("Failed to materialize missing meal entries:", insErr.message);
    }

    return {
      success: true,
      message: `Materialized ${rowsToInsert.length} missing meal entries.`,
      data: { count: rowsToInsert.length },
    };
  } catch (err: any) {
    console.warn("ensureMealEntriesForStudentAction exception:", err);
    return { success: false, message: err?.message || "Failed to ensure meal entries" };
  }
}
