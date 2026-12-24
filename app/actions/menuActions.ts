"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireMessOwner } from "@/lib/auth/serverAuth";
import { sendBulkMessNotification } from "@/lib/notifications/notificationHelper";
import { formatTime12h } from "@/lib/utils/timeFormat";

export interface ActionResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export interface DailyMenuSlotInput {
  slotName: "Morning" | "Lunch" | "Dinner";
  items: string[];
  isSpecial?: boolean;
  specialLabel?: string;
  specialPriceRupees?: string | number;
  specialPricePaise?: number;
  applySpecialSurchargeToMonthly?: boolean;
  isPublished?: boolean;
  enabledCustomPortionIds?: string[];
  hasPaneerSpecial?: boolean;
  paneerPriceRupees?: string | number;
  hasChickenSpecial?: boolean;
  chickenPriceRupees?: string | number;
}

/**
 * Save and publish daily menu with Special Meal custom pricing override support.
 */
export async function saveDailyMenuAction(input: {
  messId: string;
  date: string;
  slots: DailyMenuSlotInput[];
}): Promise<ActionResponse> {
  try {
    const auth = await requireMessOwner(input.messId);
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();

    // 1. Fetch slots for this mess to map slot names to UUIDs
    const { data: dbSlots } = await admin
      .from("meal_slots")
      .select("id, name, cutoff_time, start_time")
      .eq("mess_id", input.messId);

    const slotMap = new Map<string, { id: string; cutoffTime: string; startTime: string }>();
    dbSlots?.forEach((s: any) => {
      slotMap.set(s.name.toLowerCase(), {
        id: s.id,
        cutoffTime: s.cutoff_time ? s.cutoff_time.substring(0, 5) : "18:00",
        startTime: s.start_time ? s.start_time.substring(0, 5) : "19:30",
      });
    });

    const payload = input.slots
      .map((s) => {
        const slotInfo = slotMap.get(s.slotName.toLowerCase());
        if (!slotInfo) return null;

        const hasPaneer = Boolean(s.hasPaneerSpecial);
        const paneerPrice = hasPaneer ? Number(s.paneerPriceRupees || 100) : null;
        const hasChicken = Boolean(s.hasChickenSpecial);
        const chickenPrice = hasChicken ? Number(s.chickenPriceRupees || 120) : null;
        const isSpecial = Boolean(s.isSpecial || hasPaneer || hasChicken);
        const defaultSpecialPrice = chickenPrice || paneerPrice || (s.specialPriceRupees ? Number(s.specialPriceRupees) : null);
        const specialPricePaise = defaultSpecialPrice ? Math.round(defaultSpecialPrice * 100) : null;

        let label = s.specialLabel;
        if (!label && isSpecial) {
          if (hasPaneer && hasChicken) label = "Paneer & Chicken Special";
          else if (hasChicken) label = "Chicken Special";
          else if (hasPaneer) label = "Paneer Special";
          else label = "Special Feast";
        }

        return {
          mess_id: input.messId,
          slot_id: slotInfo.id,
          date: input.date,
          items: s.items,
          is_special: isSpecial,
          special_label: label,
          special_price: defaultSpecialPrice,
          special_price_paise: specialPricePaise,
          has_paneer_special: hasPaneer,
          paneer_price: paneerPrice,
          has_chicken_special: hasChicken,
          chicken_price: chickenPrice,
          apply_special_surcharge_to_monthly: isSpecial ? Boolean(s.applySpecialSurchargeToMonthly) : false,
          is_published: typeof s.isPublished === "boolean" ? s.isPublished : true,
          enabled_custom_portion_ids: s.enabledCustomPortionIds || [],
        };
      })
      .filter(Boolean);

    if (payload.length === 0) {
      return { success: false, message: "No valid slot data to save." };
    }

    const { error: upsertError } = await admin
      .from("menus")
      .upsert(payload, { onConflict: "mess_id,date,slot_id" });

    if (upsertError) {
      console.warn("saveDailyMenuAction upsert error:", upsertError.message);
      return { success: false, message: upsertError.message };
    }

    // 2. If any slot is a Special Meal, update non-skipped meal entries unit_price, special_choice, and price_paise_snapshot
    for (const s of input.slots) {
      const slotInfo = slotMap.get(s.slotName.toLowerCase());
      if (!slotInfo) continue;

      const hasPaneer = Boolean(s.hasPaneerSpecial);
      const paneerPrice = hasPaneer ? Number(s.paneerPriceRupees || 100) : 100;
      const hasChicken = Boolean(s.hasChickenSpecial);
      const chickenPrice = hasChicken ? Number(s.chickenPriceRupees || 120) : 120;
      const isSpecial = Boolean(s.isSpecial || hasPaneer || hasChicken);
      const defaultSpecialPrice = chickenPrice || paneerPrice || (s.specialPriceRupees ? Number(s.specialPriceRupees) : 120);
      const applySurcharge = Boolean(s.applySpecialSurchargeToMonthly);

      if (isSpecial) {
        // Fetch meal entries for this date and slot with membership plans and default_special_choice
        const { data: entries } = await admin
          .from("meal_entries")
          .select("id, status, special_choice, membership_id, memberships(id, default_special_choice, plans(type, price_paise))")
          .eq("mess_id", input.messId)
          .eq("slot_id", slotInfo.id)
          .eq("date", input.date)
          .in("status", ["expected", "eaten"]);

        if (entries && entries.length > 0) {
          for (const entry of entries as any[]) {
            const planType = entry.memberships?.plans?.type;
            const isMonthly = planType === "monthly";
            const memDefault = entry.memberships?.default_special_choice;

            let chosenDish: "paneer" | "chicken" = "paneer";
            let effectivePrice = 100;

            if (hasPaneer && !hasChicken) {
              chosenDish = "paneer";
              effectivePrice = paneerPrice;
            } else if (!hasPaneer && hasChicken) {
              chosenDish = "chicken";
              effectivePrice = chickenPrice;
            } else if (hasPaneer && hasChicken) {
              if (entry.special_choice === "chicken" || entry.special_choice === "paneer") {
                chosenDish = entry.special_choice;
              } else if (memDefault === "chicken" || memDefault === "paneer") {
                chosenDish = memDefault;
              } else {
                chosenDish = "paneer";
              }
              effectivePrice = chosenDish === "chicken" ? chickenPrice : paneerPrice;
            } else {
              effectivePrice = defaultSpecialPrice;
            }

            let unitPrice = effectivePrice;
            let paiseSnapshot = effectivePrice * 100;
            const dishLabel = chosenDish === "chicken" ? "Chicken Special" : "Paneer Special";
            let note = `${dishLabel} (₹${effectivePrice})`;

            if (isMonthly) {
              if (applySurcharge) {
                const diff = Math.max(0, effectivePrice - 80);
                unitPrice = diff;
                paiseSnapshot = diff * 100;
                note = `${dishLabel} Surcharge (+₹${diff})`;
              } else {
                unitPrice = 0;
                paiseSnapshot = 0;
                note = `${dishLabel} (Included in Monthly Plan)`;
              }
            }

            await admin
              .from("meal_entries")
              .update({
                is_special_opt_in: true,
                special_choice: (hasPaneer || hasChicken) ? chosenDish : null,
                unit_price: unitPrice,
                price_paise_snapshot: paiseSnapshot,
                override_note: note,
              })
              .eq("id", entry.id);
          }
        }

        // 3. Send localized notification for Special Meal
        const formattedCutoff = formatTime12h(slotInfo.cutoffTime);
        let specialSummary = "";
        if (hasPaneer && hasChicken) {
          specialSummary = `Paneer Special (₹${paneerPrice}) & Chicken Special (₹${chickenPrice})`;
        } else if (hasChicken) {
          specialSummary = `Chicken Special (₹${chickenPrice})`;
        } else {
          specialSummary = `Paneer Special (₹${paneerPrice})`;
        }

        await sendBulkMessNotification({
          messId: input.messId,
          type: "menu_published",
          title: "Special Feast Menu Published! 🌟",
          message: `Special Menu Published for ${s.slotName}: ${specialSummary}. Choose your preference or skip before ${formattedCutoff}.`,
          actionUrl: "/customer/today",
          metadata: {
            date: input.date,
            isSpecial: true,
            hasPaneer,
            hasChicken,
            paneerPrice,
            chickenPrice,
            slotName: s.slotName,
            cutoffTime: formattedCutoff,
          },
        });
      } else {
        // Standard menu notification
        await sendBulkMessNotification({
          messId: input.messId,
          type: "menu_published",
          title: "Today's Menu Published 🍽️",
          message: `Today's menu for ${s.slotName} has been published. Check what's cooking!`,
          actionUrl: "/customer/menu",
          metadata: { date: input.date, slotName: s.slotName },
        });
      }
    }

    return {
      success: true,
      message: "Menu published and synchronized successfully.",
    };
  } catch (err: any) {
    console.warn("saveDailyMenuAction exception:", err);
    return { success: false, message: err?.message || "Failed to save menu." };
  }
}

/**
 * Alias for saveDailyMenuAction matching requested naming convention.
 */
export const publishDailyMenuAction = saveDailyMenuAction;
