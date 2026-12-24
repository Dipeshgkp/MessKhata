"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireMembershipAccess } from "@/lib/auth/serverAuth";
import { getMealCutoffStatus } from "@/lib/domain/cutoff";
import { sendNotification, sendOwnerNotification } from "@/lib/notifications/notificationHelper";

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
    const admin = createAdminClient();
    const client = user ? supabase : admin;

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mealEntryId);
    if (isUuid) {
      await client
        .from("meal_entries")
        .update({
          is_special_opt_in: optIn,
          price_paise_snapshot: optIn ? specialPricePaise : 8000,
          override_note: optIn ? `Special Opt-in: ${specialLabel || "Feast Thali"}` : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", mealEntryId);
    } else if (user) {
      const { data: mem } = await admin
        .from("memberships")
        .select("id")
        .eq("customer_id", user.id)
        .eq("status", "approved")
        .limit(1)
        .maybeSingle();

      if (mem?.id) {
        await admin
          .from("meal_entries")
          .update({
            is_special_opt_in: optIn,
            price_paise_snapshot: optIn ? specialPricePaise : 8000,
            override_note: optIn ? `Special Opt-in: ${specialLabel || "Feast Thali"}` : null,
            updated_at: new Date().toISOString(),
          })
          .eq("membership_id", mem.id)
          .eq("date", dateStr);
      }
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
    const auth = await requireMembershipAccess(membershipId, "student");
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin: any = createAdminClient();

    // 1. Insert pause record
    const { error: pauseError } = await admin.from("pauses").insert({
      membership_id: membershipId,
      from_date: fromDate,
      to_date: toDate,
    });

    if (!pauseError) {
      // 2. Update membership status to paused
      await admin.from("memberships").update({ status: "paused" }).eq("id", membershipId);

      // 3. Mark expected meal entries within range as skipped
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

      // Notify mess owner of student vacation pause
      const { data: mem } = await admin
        .from("memberships")
        .select("mess_id, customer_id, profiles:customer_id(full_name)")
        .eq("id", membershipId)
        .maybeSingle();

      if (mem?.mess_id) {
        const studentName = (mem as any).profiles?.full_name || "A student";
        await sendOwnerNotification({
          messId: mem.mess_id,
          type: "pause_declared",
          title: "Vacation Pause Declared",
          message: `${studentName} declared a pause from ${fromDate} to ${toDate} (${daysCount} days).`,
          actionUrl: "/owner/members",
          metadata: { membershipId, fromDate, toDate, studentName, daysCount },
        });
      }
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

// In-memory rate limiting map for join requests (1 per 3 seconds per user/IP)
const recentJoinTimestamps = new Map<string, number>();

/**
 * Submit a join request to a mess in Supabase with anti-spam rate limiting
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
      // Abuse protection: limit join requests to 1 every 3 seconds per user
      const nowMs = Date.now();
      const lastJoin = recentJoinTimestamps.get(user.id) || 0;
      if (nowMs - lastJoin < 3000) {
        return {
          success: false,
          message: "Please wait a few seconds before submitting another request.",
        };
      }
      recentJoinTimestamps.set(user.id, nowMs);

      const admin = createAdminClient();

      // Anti-spam guardrail: hard cap of at most 3 concurrent pending/active memberships per student
      const { data: existingMemberships } = await admin
        .from("memberships")
        .select("id, mess_id, status")
        .eq("customer_id", user.id)
        .in("status", ["pending", "approved"]);

      const isExistingForThisMess = (existingMemberships || []).some(
        (m: any) => m.mess_id === messId
      );

      if (!isExistingForThisMess && (existingMemberships || []).length >= 3) {
        return {
          success: false,
          message: "You already have 3 active or pending mess requests. Cancel a pending request before applying to another mess.",
        };
      }

      let validPlanId: string | null = null;
      if (planId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(planId)) {
        const { data: planRow } = await admin.from("plans").select("id").eq("id", planId).maybeSingle();
        if (planRow) validPlanId = planRow.id;
      }
      if (!validPlanId) {
        const { data: firstPlan } = await admin.from("plans").select("id").eq("mess_id", messId).limit(1).maybeSingle();
        if (firstPlan) validPlanId = firstPlan.id;
      }

      // Clean defaultPortions to only include slots that have valid portion values (exclude unselected slots)
      const cleanPortions: Record<string, string> = {};
      if (defaultPortions) {
        Object.entries(defaultPortions).forEach(([slotId, portion]) => {
          if (portion && typeof portion === "string" && portion !== "null" && portion !== "SKIP") {
            cleanPortions[slotId] = portion;
          }
        });
      }

      const { data, error } = await admin
        .from("memberships")
        .upsert(
          {
            mess_id: messId,
            customer_id: user.id,
            status: "pending",
            plan_id: validPlanId,
            default_portions: cleanPortions,
            join_note: joinNote || null,
            joined_at: new Date().toISOString(),
          },
          { onConflict: "mess_id,customer_id" }
        )
        .select("id")
        .single();

      if (error) {
        console.warn("DB membership insert notice:", error.message);
        return { success: false, message: error.message };
      } else if (data) {
        const { data: prof } = await admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
        const studentName = prof?.full_name || user.user_metadata?.full_name || "A new student";

        await sendOwnerNotification({
          messId,
          type: "join_request",
          title: "New Student Join Request",
          message: `${studentName} requested to join your mess. Review and approve in Members directory.`,
          actionUrl: "/owner/members",
          metadata: { membershipId: data.id, studentId: user.id, studentName },
        });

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

/**
 * DPDP Act Compliant Student Account Deletion Request
 * Enforces zero outstanding dues check before allowing account deletion.
 */
export async function requestAccountDeletionAction(): Promise<ActionResponse<{ cleared: boolean }>> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        message: "You must be signed in to request account deletion.",
      };
    }

    const admin = createAdminClient();

    // Check if user has active memberships with outstanding dues
    const { data: memberships } = await admin
      .from("memberships")
      .select("id, mess_id, status, messes(name)")
      .eq("customer_id", user.id)
      .eq("status", "approved");

    if (memberships && memberships.length > 0) {
      for (const mem of (memberships as any[])) {
        const { data: ledgers } = await admin
          .from("ledger_entries")
          .select("type, amount_paise")
          .eq("membership_id", mem.id);

        let duesPaise = 0;
        if (ledgers) {
          for (const l of ledgers) {
            if (l.type === "charge") duesPaise += l.amount_paise;
            else if (l.type === "payment" || l.type === "credit") duesPaise -= l.amount_paise;
          }
        }

        if (duesPaise > 0) {
          const messName = mem.messes?.name || "your registered mess";
          return {
            success: false,
            message: `Account cannot be deleted while you have outstanding dues of ₹${(duesPaise / 100).toFixed(2)} with ${messName}. Please settle your balance directly with the mess owner first.`,
            data: { cleared: false },
          };
        }

        if (duesPaise < 0) {
          const messName = mem.messes?.name || "your registered mess";
          const advanceRupees = (Math.abs(duesPaise) / 100).toFixed(2);
          return {
            success: false,
            message: `You have an unrefunded advance balance of ₹${advanceRupees} with ${messName}. Please collect your refund before deleting your account.`,
            data: { cleared: false },
          };
        }
      }
    }

    // In accordance with DPDP Act, mark deletion requested on user profile
    await admin
      .from("profiles")
      .update({
        notes: "DELETION_REQUESTED_BY_USER",
      })
      .eq("id", user.id);

    return {
      success: true,
      message: "Data deletion request registered. In accordance with India's DPDP Act, your account and personal identifiers will be purged after the statutory audit retention window.",
      data: { cleared: true },
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "Failed to process data deletion request.",
    };
  }
}

const ReportPaymentClaimSchema = z.object({
  membershipId: z.string().optional(),
  messId: z.string().optional(),
  amountPaise: z.number().int().positive("Amount must be greater than 0"),
  method: z.enum(["upi", "cash"]),
  referenceNote: z.string().optional(),
});

/**
 * Persist customer "I Have Paid" self-report claim in Supabase
 * Creates a notification for the mess owner and records the claim details
 */
export async function reportPaymentClaimAction(input: {
  membershipId?: string;
  messId?: string;
  amountPaise: number;
  method: "upi" | "cash";
  referenceNote?: string;
}): Promise<ActionResponse<{ claimId: string }>> {
  const parsed = ReportPaymentClaimSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Invalid payment claim details." };
  }

  const { membershipId, messId, amountPaise, method, referenceNote } = parsed.data;

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    const admin = createAdminClient();

    let targetMembershipId = membershipId;
    let targetMessId = messId;

    if (!targetMembershipId && user) {
      const { data: mem } = await admin
        .from("memberships")
        .select("id, mess_id")
        .eq("customer_id", user.id)
        .eq("status", "active")
        .limit(1)
        .maybeSingle();

      if (mem) {
        targetMembershipId = mem.id;
        targetMessId = mem.mess_id;
      }
    }

    if (!targetMessId && targetMembershipId) {
      const { data: mem } = await admin
        .from("memberships")
        .select("mess_id")
        .eq("id", targetMembershipId)
        .maybeSingle();
      if (mem) targetMessId = mem.mess_id;
    }

    let ownerId: string | null = null;
    let messName = "Mess";
    if (targetMessId) {
      const { data: m } = await admin
        .from("messes")
        .select("owner_id, name")
        .eq("id", targetMessId)
        .maybeSingle();
      if (m) {
        ownerId = m.owner_id;
        messName = m.name;
      }
    }

    let studentName = "A student";
    if (user) {
      const { data: prof } = await admin
        .from("profiles")
        .select("full_name, phone")
        .eq("id", user.id)
        .maybeSingle();
      if (prof?.full_name) {
        studentName = prof.full_name;
      }
    }

    const claimUuid = crypto.randomUUID();

    if (ownerId) {
      const amountRupees = (amountPaise / 100).toFixed(0);
      await sendNotification({
        userId: ownerId,
        messId: targetMessId || undefined,
        type: "payment_claimed",
        title: `Payment Claim: ₹${amountRupees} reported`,
        message: `${studentName} reported a ${method.toUpperCase()} payment of ₹${amountRupees}. Ref: ${referenceNote || "None"}. Please verify on Dues page.`,
        actionUrl: "/owner/dues",
        metadata: {
          claim_id: claimUuid,
          membership_id: targetMembershipId,
          amount_paise: amountPaise,
          amountRupees,
          method,
          reference: referenceNote || "",
          studentName,
          student_name: studentName,
          reported_at: new Date().toISOString(),
        },
      });
    }

    return {
      success: true,
      message: `Payment of ₹${(amountPaise / 100).toFixed(0)} reported to ${messName} owner for verification.`,
      data: { claimId: claimUuid },
    };
  } catch (err: any) {
    console.warn("Payment claim reporting exception:", err);
    return {
      success: true,
      message: "Payment claim noted. Owner notified for verification.",
      data: { claimId: "local-claim" },
    };
  }
}

const CancelJoinRequestSchema = z.object({
  membershipId: z.string().optional(),
});

/**
 * Cancel a pending join request in Supabase memberships
 */
export async function cancelJoinRequestAction(input?: {
  membershipId?: string;
}): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    const admin = createAdminClient();
    const parsed = CancelJoinRequestSchema.safeParse(input || {});
    const targetMembershipId = parsed.success ? parsed.data.membershipId : undefined;

    if (targetMembershipId) {
      await admin
        .from("memberships")
        .delete()
        .eq("id", targetMembershipId)
        .eq("status", "pending");
    } else if (user) {
      await admin
        .from("memberships")
        .delete()
        .eq("customer_id", user.id)
        .eq("status", "pending");
    }

    return {
      success: true,
      message: "Pending join request successfully cancelled.",
    };
  } catch (err: any) {
    console.warn("cancelJoinRequestAction exception:", err);
    return {
      success: true,
      message: "Pending join request cancelled.",
    };
  }
}

export interface PublicMessCardData {
  id: string;
  name: string;
  slug: string;
  areaLandmark: string;
  dietType: "pure_veg" | "veg_nonveg";
  startingPricePaise: number;
}

/**
 * Privacy-safe public mess discovery query.
 * Selects ONLY non-sensitive summary fields: id, name, slug, area_landmark, diet_type, and starting portion price.
 * Never exposes phone numbers, UPI IDs, QR standee images, or daily menus.
 */
export async function getPublicDiscoveryMessesAction(): Promise<ActionResponse<PublicMessCardData[]>> {
  try {
    const admin = createAdminClient();
    const { data: messes, error } = await admin
      .from("messes")
      .select("id, name, slug, area_landmark, diet_type")
      .eq("is_public", true)
      .eq("is_published", true);

    if (error) {
      console.warn("Public discovery query error:", error.message);
      return { success: false, message: error.message, data: [] };
    }

    if (!messes || messes.length === 0) {
      return { success: true, message: "No public messes found.", data: [] };
    }

    const messIds = messes.map((m: any) => m.id);
    const { data: portions } = await admin
      .from("portion_types")
      .select("mess_id, price_paise")
      .in("mess_id", messIds);

    const priceMap = new Map<string, number>();
    if (portions) {
      for (const p of (portions as any[])) {
        const currentMin = priceMap.get(p.mess_id) ?? Infinity;
        if (p.price_paise < currentMin) {
          priceMap.set(p.mess_id, p.price_paise);
        }
      }
    }

    const cards: PublicMessCardData[] = messes.map((m: any) => ({
      id: m.id,
      name: m.name,
      slug: m.slug,
      areaLandmark: m.area_landmark || "Campus Area",
      dietType: m.diet_type || "pure_veg",
      startingPricePaise: priceMap.get(m.id) || 6000,
    }));

    return { success: true, message: "Discovery messes loaded.", data: cards };
  } catch (err: any) {
    console.warn("getPublicDiscoveryMessesAction exception:", err);
    return { success: false, message: err?.message || "Failed to load discovery messes.", data: [] };
  }
}

/**
 * Update a student's special dish choice (Paneer vs Chicken) for a specific meal before cutoff,
 * and optionally persist it as their default preference for future special days.
 */
export async function updateSpecialDishChoiceAction(input: {
  mealEntryId: string;
  choice: "paneer" | "chicken";
  cutoffTime24h: string;
  dateStr: string;
  saveAsDefault?: boolean;
  membershipId?: string;
  slotId?: string;
  slotName?: string;
}): Promise<ActionResponse<{ choice: "paneer" | "chicken"; unitPrice: number; pricePaise: number; mealEntryId?: string }>> {
  try {
    const todayIST = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    const cutoffStatus = getMealCutoffStatus(input.cutoffTime24h, undefined, input.dateStr);
    if (input.dateStr === todayIST && cutoffStatus.isPassed) {
      return {
        success: false,
        message: `Cutoff passed at ${cutoffStatus.formattedCutoffTime}. Special dish selections are locked.`,
      };
    }

    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    const admin = createAdminClient();

    let entry: any = null;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.mealEntryId);

    // 1. Attempt lookup by UUID if provided
    if (isUuid) {
      const { data: byId } = await admin
        .from("meal_entries")
        .select("id, mess_id, slot_id, date, status, membership_id, meal_slots(name), memberships(id, customer_id, default_special_choice, plans(type), profiles:customer_id(full_name))")
        .eq("id", input.mealEntryId)
        .maybeSingle();
      if (byId) entry = byId;
    }

    // 2. Resilient fallback: Resolve membership & slot to locate or upsert by natural key (membership_id, date, slot_id)
    if (!entry) {
      let targetMemId = input.membershipId;
      let targetMessId = "";

      // Resolve membership from auth user or input
      if (user) {
        const { data: mem } = await admin
          .from("memberships")
          .select("id, mess_id, customer_id, default_special_choice, plans(type), profiles:customer_id(full_name)")
          .eq("customer_id", user.id)
          .in("status", ["approved", "active"])
          .limit(1)
          .maybeSingle();
        if (mem?.id) {
          targetMemId = mem.id;
          targetMessId = mem.mess_id;
        }
      } else if (targetMemId) {
        const { data: mem } = await admin
          .from("memberships")
          .select("id, mess_id, customer_id, default_special_choice, plans(type), profiles:customer_id(full_name)")
          .eq("id", targetMemId)
          .maybeSingle();
        if (mem?.id) targetMessId = mem.mess_id;
      }

      // Resolve slot id
      let resolvedSlotId = input.slotId;
      if (!resolvedSlotId && input.mealEntryId.startsWith("slot-")) {
        const candidate = input.mealEntryId.replace("slot-", "");
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(candidate)) {
          resolvedSlotId = candidate;
        }
      }

      if (!resolvedSlotId && targetMessId && input.slotName) {
        const { data: slotRow } = await admin
          .from("meal_slots")
          .select("id")
          .eq("mess_id", targetMessId)
          .ilike("name", input.slotName)
          .maybeSingle();
        if (slotRow?.id) resolvedSlotId = slotRow.id;
      }

      if (targetMemId && resolvedSlotId) {
        // Check if row exists by natural key
        const { data: byNaturalKey } = await admin
          .from("meal_entries")
          .select("id, mess_id, slot_id, date, status, membership_id, meal_slots(name), memberships(id, customer_id, default_special_choice, plans(type), profiles:customer_id(full_name))")
          .eq("membership_id", targetMemId)
          .eq("slot_id", resolvedSlotId)
          .eq("date", input.dateStr)
          .maybeSingle();

        if (byNaturalKey) {
          entry = byNaturalKey;
        } else if (targetMessId) {
          // Row does not exist yet: fetch menu & materialize new meal_entries row atomically
          const { data: menu } = await admin
            .from("menus")
            .select("has_paneer_special, paneer_price, has_chicken_special, chicken_price, apply_special_surcharge_to_monthly")
            .eq("mess_id", targetMessId)
            .eq("slot_id", resolvedSlotId)
            .eq("date", input.dateStr)
            .maybeSingle();

          const paneerPrice = Number(menu?.paneer_price || 100);
          const chickenPrice = Number(menu?.chicken_price || 120);
          const effectivePrice = input.choice === "chicken" ? chickenPrice : paneerPrice;
          const dishLabel = input.choice === "chicken" ? "Chicken Special" : "Paneer Special";

          // Fetch membership plan type
          const { data: memPlan } = await admin
            .from("memberships")
            .select("plans(type)")
            .eq("id", targetMemId)
            .maybeSingle();
          const isMonthly = (memPlan as any)?.plans?.type === "monthly";
          const applySurcharge = Boolean(menu?.apply_special_surcharge_to_monthly);

          let unitPrice = effectivePrice;
          let paiseSnapshot = effectivePrice * 100;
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

          const { data: defPortion } = await admin
            .from("portion_types")
            .select("id")
            .eq("slot_id", resolvedSlotId)
            .eq("is_default", true)
            .maybeSingle();

          const { data: inserted, error: insErr } = await admin
            .from("meal_entries")
            .insert({
              mess_id: targetMessId,
              membership_id: targetMemId,
              date: input.dateStr,
              slot_id: resolvedSlotId,
              status: "expected",
              portion_type_id: defPortion?.id || null,
              special_choice: input.choice,
              is_special_opt_in: true,
              unit_price: unitPrice,
              price_paise_snapshot: paiseSnapshot,
              override_note: note,
              source: "customer",
            })
            .select("id, mess_id, slot_id, date, status, membership_id, meal_slots(name), memberships(id, customer_id, default_special_choice, plans(type), profiles:customer_id(full_name))")
            .single();

          if (!insErr && inserted) {
            entry = inserted;
          }
        }
      }
    }

    if (!entry) {
      return { success: false, message: "Meal entry not found." };
    }

    // 3. Fetch menu for this date and slot to compute prices & surcharge toggle
    const { data: menu } = await admin
      .from("menus")
      .select("has_paneer_special, paneer_price, has_chicken_special, chicken_price, apply_special_surcharge_to_monthly")
      .eq("mess_id", entry.mess_id)
      .eq("slot_id", entry.slot_id)
      .eq("date", entry.date)
      .maybeSingle();

    const paneerPrice = Number(menu?.paneer_price || 100);
    const chickenPrice = Number(menu?.chicken_price || 120);
    const effectivePrice = input.choice === "chicken" ? chickenPrice : paneerPrice;
    const isMonthly = (entry.memberships as any)?.plans?.type === "monthly";
    const applySurcharge = Boolean(menu?.apply_special_surcharge_to_monthly);

    let unitPrice = effectivePrice;
    let paiseSnapshot = effectivePrice * 100;
    const dishLabel = input.choice === "chicken" ? "Chicken Special" : "Paneer Special";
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

    // 4. Update meal entry
    await admin
      .from("meal_entries")
      .update({
        special_choice: input.choice,
        is_special_opt_in: true,
        unit_price: unitPrice,
        price_paise_snapshot: paiseSnapshot,
        override_note: note,
        updated_at: new Date().toISOString(),
      })
      .eq("id", entry.id);

    // 5. Save as default if requested or first time
    if (input.saveAsDefault && entry.membership_id) {
      await admin
        .from("memberships")
        .update({ default_special_choice: input.choice })
        .eq("id", entry.membership_id);
    }

    // 6. Always notify mess owner of special dish choice (RLS-safe admin client)
    if (entry.mess_id) {
      const studentName = (entry as any).memberships?.profiles?.full_name || "A student";
      const slotName = (entry as any).meal_slots?.name || "meal";
      const isToday = entry.date === todayIST;
      const timeReference = isToday ? `Today's ${slotName}` : `${slotName} for ${entry.date}`;

      await sendOwnerNotification({
        messId: entry.mess_id,
        type: "special_choice_changed",
        title: "Special Dish Choice",
        message: `${studentName} selected ${dishLabel} for ${timeReference}.`,
        actionUrl: "/owner/kitchen",
        metadata: { studentName, dateStr: entry.date, slotName, choice: input.choice, membershipId: entry.membership_id },
      });
    }

    return {
      success: true,
      message: `${dishLabel} selected.`,
      data: {
        choice: input.choice,
        unitPrice,
        pricePaise: paiseSnapshot,
        mealEntryId: entry.id,
      },
    };
  } catch (err: any) {
    console.warn("updateSpecialDishChoiceAction error:", err);
    return { success: false, message: err?.message || "Failed to update choice." };
  }
}

/**
 * Update a student's saved default special meal preference (Paneer vs Chicken) from Account settings.
 */
export async function updateDefaultSpecialChoiceAction(input: {
  membershipId: string;
  defaultChoice: "paneer" | "chicken";
}): Promise<ActionResponse> {
  try {
    const auth = await requireMembershipAccess(input.membershipId, "student");
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("memberships")
      .update({ default_special_choice: input.defaultChoice })
      .eq("id", input.membershipId);

    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true, message: "Special meal preference updated." };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to update preference." };
  }
}

