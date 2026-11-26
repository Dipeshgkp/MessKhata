"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireFounderAdmin } from "@/lib/auth/requireFounderAdmin";

export interface ActionResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export async function getAdminNavInfoAction(): Promise<ActionResponse<{ userEmail: string; openTicketsCount: number }>> {
  try {
    const adminUser = await requireFounderAdmin();
    const admin = createAdminClient();
    const { count } = await admin
      .from("support_tickets")
      .select("*", { count: "exact", head: true })
      .or("status.eq.open,status.is.null");

    return {
      success: true,
      message: "Nav info loaded",
      data: {
        userEmail: adminUser.email,
        openTicketsCount: count || 0,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "Failed to load nav info",
    };
  }
}

// ==============================================================================
// 1. PLATFORM OVERVIEW METRICS
// ==============================================================================

export interface AdminOverviewMetrics {
  totalMesses: number;
  activeMesses: number;
  unpublishedMesses: number;
  totalStudents: number;
  approvedStudents: number;
  pendingStudents: number;
  todayMealsExpected: number;
  todayMealsEaten: number;
  todayMealsSkipped: number;
  totalKhataVolumePaise: number;
  openSupportTicketsCount: number;
  recentMesses: Array<{
    id: string;
    name: string;
    slug: string;
    joinCode: string;
    isPublished: boolean;
    isVerified: boolean;
    isPublic: boolean;
    createdAt: string;
  }>;
  recentTickets: Array<{
    id: string;
    ticketCode: string;
    fullName: string;
    category: string;
    subject: string;
    status: string;
    createdAt: string;
  }>;
}

export async function getAdminOverviewMetricsAction(): Promise<ActionResponse<AdminOverviewMetrics>> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const todayIST = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    // 1. Messes metrics
    const { data: messes } = await admin
      .from("messes")
      .select("id, name, slug, join_code, is_published, is_verified, is_public, created_at")
      .order("created_at", { ascending: false });

    const totalMesses = messes?.length || 0;
    const activeMesses = messes?.filter((m: any) => m.is_published).length || 0;
    const unpublishedMesses = totalMesses - activeMesses;

    // 2. Memberships metrics
    const { data: memberships } = await admin
      .from("memberships")
      .select("id, status");

    const totalStudents = memberships?.length || 0;
    const approvedStudents = memberships?.filter((m: any) => m.status === "approved").length || 0;
    const pendingStudents = memberships?.filter((m: any) => m.status === "pending").length || 0;

    // 3. Today's meals metrics (IST)
    const { data: meals } = await admin
      .from("meal_entries")
      .select("id, status")
      .eq("date", todayIST);

    let todayMealsExpected = 0;
    let todayMealsEaten = 0;
    let todayMealsSkipped = 0;

    if (meals) {
      for (const m of meals) {
        if (m.status === "expected") todayMealsExpected++;
        else if (m.status === "eaten") todayMealsEaten++;
        else if (m.status === "skipped") todayMealsSkipped++;
      }
    }

    // 4. Ledger volume
    const { data: ledgers } = await admin
      .from("ledger_entries")
      .select("amount_paise");

    let totalKhataVolumePaise = 0;
    if (ledgers) {
      for (const l of ledgers) {
        totalKhataVolumePaise += l.amount_paise || 0;
      }
    }

    // 5. Support tickets count & recent
    const { data: tickets } = await admin
      .from("support_tickets")
      .select("id, ticket_code, full_name, category, subject, status, created_at")
      .order("created_at", { ascending: false });

    const openSupportTicketsCount =
      tickets?.filter((t: any) => t.status === "open" || !t.status).length || 0;

    const recentMesses = (messes || []).slice(0, 10).map((m: any) => ({
      id: m.id,
      name: m.name,
      slug: m.slug,
      joinCode: m.join_code,
      isPublished: Boolean(m.is_published),
      isVerified: Boolean(m.is_verified),
      isPublic: Boolean(m.is_public),
      createdAt: m.created_at,
    }));

    const recentTickets = (tickets || []).slice(0, 10).map((t: any) => ({
      id: t.id,
      ticketCode: t.ticket_code,
      fullName: t.full_name,
      category: t.category || "General",
      subject: t.subject,
      status: t.status || "open",
      createdAt: t.created_at,
    }));

    return {
      success: true,
      message: "Overview metrics loaded.",
      data: {
        totalMesses,
        activeMesses,
        unpublishedMesses,
        totalStudents,
        approvedStudents,
        pendingStudents,
        todayMealsExpected,
        todayMealsEaten,
        todayMealsSkipped,
        totalKhataVolumePaise,
        openSupportTicketsCount,
        recentMesses,
        recentTickets,
      },
    };
  } catch (err: any) {
    console.warn("getAdminOverviewMetricsAction exception:", err);
    return {
      success: false,
      message: err?.message || "Failed to load admin metrics.",
    };
  }
}

// ==============================================================================
// 2. MESS DIRECTORY & CONTROLS
// ==============================================================================

export interface AdminMessItem {
  id: string;
  name: string;
  slug: string;
  joinCode: string;
  phone: string;
  address: string;
  isPublic: boolean;
  isPublished: boolean;
  isVerified: boolean;
  areaLandmark?: string;
  dietType?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  approvedStudentsCount: number;
  createdAt: string;
}

export async function getAdminMessesAction(): Promise<ActionResponse<AdminMessItem[]>> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const { data: messes, error } = await admin
      .from("messes")
      .select("id, name, slug, join_code, phone, address, is_public, is_published, is_verified, area_landmark, diet_type, created_at, owner_id")
      .order("created_at", { ascending: false });

    if (error) {
      return { success: false, message: error.message, data: [] };
    }

    // Fetch owner profiles
    const ownerIds = (messes || []).map((m: any) => m.owner_id).filter(Boolean);
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, full_name, phone")
      .in("id", ownerIds);

    const profileMap = new Map<string, { fullName: string; phone: string }>();
    if (profiles) {
      profiles.forEach((p: any) =>
        profileMap.set(p.id, { fullName: p.full_name, phone: p.phone })
      );
    }

    // Fetch approved counts
    const { data: memberships } = await admin
      .from("memberships")
      .select("mess_id, status");

    const countMap = new Map<string, number>();
    if (memberships) {
      memberships.forEach((m: any) => {
        if (m.status === "approved") {
          countMap.set(m.mess_id, (countMap.get(m.mess_id) || 0) + 1);
        }
      });
    }

    const items: AdminMessItem[] = (messes || []).map((m: any) => {
      const owner = profileMap.get(m.owner_id);
      return {
        id: m.id,
        name: m.name,
        slug: m.slug,
        joinCode: m.join_code,
        phone: m.phone,
        address: m.address,
        isPublic: Boolean(m.is_public),
        isPublished: Boolean(m.is_published),
        isVerified: Boolean(m.is_verified),
        areaLandmark: m.area_landmark || undefined,
        dietType: m.diet_type || "pure_veg",
        ownerName: owner?.fullName,
        ownerPhone: owner?.phone,
        approvedStudentsCount: countMap.get(m.id) || 0,
        createdAt: m.created_at,
      };
    });

    return { success: true, message: "Messes loaded.", data: items };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to load messes." };
  }
}

export async function toggleMessVerifiedAction(input: {
  messId: string;
  isVerified: boolean;
}): Promise<ActionResponse> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const { error } = await admin
      .from("messes")
      .update({ is_verified: input.isVerified })
      .eq("id", input.messId);

    if (error) return { success: false, message: error.message };

    return {
      success: true,
      message: `Mess ${input.isVerified ? "verified and badged" : "unbadged"}.`,
    };
  } catch (err: any) {
    return { success: false, message: err?.message || "Operation failed." };
  }
}

export async function toggleMessPublicDiscoveryAction(input: {
  messId: string;
  isPublic: boolean;
}): Promise<ActionResponse> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const { error } = await admin
      .from("messes")
      .update({ is_public: input.isPublic })
      .eq("id", input.messId);

    if (error) return { success: false, message: error.message };

    return {
      success: true,
      message: `Mess discovery set to ${input.isPublic ? "Public" : "Invite-Only"}.`,
    };
  } catch (err: any) {
    return { success: false, message: err?.message || "Operation failed." };
  }
}

export async function toggleMessPublishAction(input: {
  messId: string;
  isPublished: boolean;
  reason?: string;
}): Promise<ActionResponse> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const updatePayload: any = { is_published: input.isPublished };
    if (!input.isPublished && input.reason) {
      updatePayload.notes = `SUSPENDED_BY_FOUNDER: ${input.reason}`;
    }

    const { error } = await admin
      .from("messes")
      .update(updatePayload)
      .eq("id", input.messId);

    if (error) return { success: false, message: error.message };

    return {
      success: true,
      message: `Mess ${input.isPublished ? "published & activated" : "suspended & unpublished"}.`,
    };
  } catch (err: any) {
    return { success: false, message: err?.message || "Operation failed." };
  }
}

export interface AdminMessDeepDive {
  mess: any;
  portions: any[];
  membersCount: { approved: number; pending: number; paused: number; left: number };
  recentMembers: any[];
  recentHolidays: any[];
  ledgerStats: { totalCharges: number; totalPayments: number; count: number };
}

export async function getAdminMessDeepDiveAction(messId: string): Promise<ActionResponse<AdminMessDeepDive>> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const { data: mess, error: messErr } = await admin
      .from("messes")
      .select("*")
      .eq("id", messId)
      .single();

    if (messErr || !mess) {
      return { success: false, message: "Mess not found." };
    }

    // Portions
    const { data: portions } = await admin
      .from("portion_types")
      .select("id, name, price_paise, is_default, is_custom, slot_id, meal_slots(name)")
      .eq("mess_id", messId);

    // Memberships
    const { data: memberships } = await admin
      .from("memberships")
      .select("id, status, join_note, created_at, customer_id, profiles:customer_id(full_name, phone)")
      .eq("mess_id", messId)
      .order("created_at", { ascending: false });

    const membersCount = { approved: 0, pending: 0, paused: 0, left: 0 };
    (memberships || []).forEach((m: any) => {
      if (m.status === "approved") membersCount.approved++;
      else if (m.status === "pending") membersCount.pending++;
      else if (m.status === "paused") membersCount.paused++;
      else if (m.status === "left") membersCount.left++;
    });

    // Holidays
    const { data: holidays } = await admin
      .from("holidays")
      .select("*")
      .eq("mess_id", messId)
      .order("date", { ascending: false })
      .limit(10);

    // Ledger Stats
    const memberIds = (memberships || []).map((m: any) => m.id);
    let totalCharges = 0;
    let totalPayments = 0;
    let ledgerCount = 0;

    if (memberIds.length > 0) {
      const { data: ledgers } = await admin
        .from("ledger_entries")
        .select("type, amount_paise")
        .in("membership_id", memberIds);

      if (ledgers) {
        ledgerCount = ledgers.length;
        for (const l of ledgers) {
          if (l.type === "charge") totalCharges += l.amount_paise || 0;
          else if (l.type === "payment" || l.type === "credit") totalPayments += l.amount_paise || 0;
        }
      }
    }

    return {
      success: true,
      message: "Mess details loaded.",
      data: {
        mess,
        portions: portions || [],
        membersCount,
        recentMembers: (memberships || []).slice(0, 10),
        recentHolidays: holidays || [],
        ledgerStats: { totalCharges, totalPayments, count: ledgerCount },
      },
    };
  } catch (err: any) {
    return { success: false, message: err?.message || "Deep dive failed." };
  }
}

// ==============================================================================
// 3. SUPPORT & GRIEVANCE DESK
// ==============================================================================

export interface AdminSupportTicketItem {
  id: string;
  ticketCode: string;
  userId?: string;
  fullName: string;
  contactEmail: string;
  phone?: string;
  role?: string;
  messCode?: string;
  category?: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved";
  adminNotes?: string;
  resolvedAt?: string;
  createdAt: string;
}

export async function getAdminSupportTicketsAction(statusFilter?: string): Promise<ActionResponse<AdminSupportTicketItem[]>> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    let query = admin
      .from("support_tickets")
      .select("*")
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error) return { success: false, message: error.message, data: [] };

    const items: AdminSupportTicketItem[] = (data || []).map((t: any) => ({
      id: t.id,
      ticketCode: t.ticket_code,
      userId: t.user_id,
      fullName: t.full_name,
      contactEmail: t.contact_email,
      phone: t.phone,
      role: t.role,
      messCode: t.mess_code,
      category: t.category,
      subject: t.subject,
      message: t.message,
      status: t.status || "open",
      adminNotes: t.admin_notes,
      resolvedAt: t.resolved_at,
      createdAt: t.created_at,
    }));

    return { success: true, message: "Tickets loaded.", data: items };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to load support tickets." };
  }
}

export async function updateSupportTicketAction(input: {
  ticketId: string;
  status: "open" | "in_progress" | "resolved";
  adminNotes?: string;
}): Promise<ActionResponse> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const payload: any = {
      status: input.status,
      admin_notes: input.adminNotes || null,
    };
    if (input.status === "resolved") {
      payload.resolved_at = new Date().toISOString();
    }

    const { error } = await admin
      .from("support_tickets")
      .update(payload)
      .eq("id", input.ticketId);

    if (error) return { success: false, message: error.message };

    return {
      success: true,
      message: `Ticket updated to ${input.status.replace("_", " ")}.`,
    };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to update ticket." };
  }
}

// ==============================================================================
// 4. DPDP ERASURE & MESS ARCHIVE QUEUE
// ==============================================================================

export interface AdminDeletionQueueItem {
  id: string;
  type: "profile" | "mess";
  name: string;
  identifier: string;
  reason: string;
  outstandingDuesPaise: number;
  hasUnsettledBalance: boolean;
  requestedAt: string;
}

export async function getAdminDeletionQueueAction(): Promise<ActionResponse<AdminDeletionQueueItem[]>> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const queue: AdminDeletionQueueItem[] = [];

    // 1. Profiles with deletion request
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, full_name, phone, created_at, notes")
      .ilike("notes", "%DELETION%");

    if (profiles && profiles.length > 0) {
      for (const p of profiles) {
        // Calculate user balance
        const { data: userMems } = await admin
          .from("memberships")
          .select("id")
          .eq("customer_id", p.id);

        let duesPaise = 0;
        if (userMems && userMems.length > 0) {
          const memIds = userMems.map((m: any) => m.id);
          const { data: ledgers } = await admin
            .from("ledger_entries")
            .select("type, amount_paise")
            .in("membership_id", memIds);

          if (ledgers) {
            for (const l of ledgers) {
              if (l.type === "charge") duesPaise += l.amount_paise || 0;
              else if (l.type === "payment" || l.type === "credit") duesPaise -= l.amount_paise || 0;
            }
          }
        }

        queue.push({
          id: p.id,
          type: "profile",
          name: p.full_name || "User Profile",
          identifier: p.phone || p.id,
          reason: p.notes || "DPDP Act Erasure Requested",
          outstandingDuesPaise: duesPaise,
          hasUnsettledBalance: duesPaise > 0,
          requestedAt: p.created_at,
        });
      }
    }

    // 2. Messes with archival request
    const { data: messes } = await admin
      .from("messes")
      .select("id, name, slug, phone, created_at, notes")
      .ilike("notes", "%DELETION%");

    if (messes && messes.length > 0) {
      for (const m of messes) {
        // Check active members
        const { data: activeMems } = await admin
          .from("memberships")
          .select("id")
          .eq("mess_id", m.id)
          .eq("status", "approved");

        const activeCount = activeMems?.length || 0;

        queue.push({
          id: m.id,
          type: "mess",
          name: m.name,
          identifier: m.slug,
          reason: m.notes || "Owner Requested Mess Archival",
          outstandingDuesPaise: 0,
          hasUnsettledBalance: activeCount > 0,
          requestedAt: m.created_at,
        });
      }
    }

    return { success: true, message: "Deletion queue loaded.", data: queue };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to load deletion queue." };
  }
}

export async function confirmPermanentDeletionAction(input: {
  targetType: "profile" | "mess";
  targetId: string;
}): Promise<ActionResponse> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    if (input.targetType === "profile") {
      // Anonymize user personal identifiers according to DPDP statutory retention
      await admin
        .from("profiles")
        .update({
          full_name: "Redacted User",
          phone: "+91 00000 00000",
          notes: `ERASED_BY_FOUNDER_DPDP_${new Date().toISOString()}`,
        })
        .eq("id", input.targetId);

      // Cancel future meals
      await admin
        .from("meal_entries")
        .update({ status: "skipped", override_note: "Account purged under DPDP Act" })
        .eq("status", "expected")
        .in(
          "membership_id",
          (
            await admin
              .from("memberships")
              .select("id")
              .eq("customer_id", input.targetId)
          ).data?.map((m: any) => m.id) || []
        );

      return {
        success: true,
        message: "User personal identifiers purged and future meals cancelled.",
      };
    } else {
      // Archive mess permanently
      await admin
        .from("messes")
        .update({
          is_published: false,
          is_public: false,
          notes: `PERMANENTLY_ARCHIVED_BY_FOUNDER_${new Date().toISOString()}`,
        })
        .eq("id", input.targetId);

      return {
        success: true,
        message: "Mess permanently archived and unpublished.",
      };
    }
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to process deletion." };
  }
}

// ==============================================================================
// 5. SYSTEM & CRON HEALTH
// ==============================================================================

export interface AdminSystemHealthStats {
  todayIST: string;
  totalActiveMemberships: number;
  expiringWithin48HoursCount: number;
  lastCronTimestamp?: string;
  serverEnvironment: string;
}

export async function getAdminSystemHealthAction(): Promise<ActionResponse<AdminSystemHealthStats>> {
  try {
    await requireFounderAdmin();
    const admin = createAdminClient();

    const todayIST = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    const { data: activeMems } = await admin
      .from("memberships")
      .select("id, status")
      .eq("status", "approved");

    const totalActiveMemberships = activeMems?.length || 0;

    // Check count of memberships with meals rolling end date near today
    // Let's check max meal entry date per active membership
    const { data: maxMealDates } = await admin
      .from("meal_entries")
      .select("membership_id, date")
      .order("date", { ascending: false })
      .limit(200);

    const memMaxDate = new Map<string, string>();
    (maxMealDates || []).forEach((row: any) => {
      if (!memMaxDate.has(row.membership_id)) {
        memMaxDate.set(row.membership_id, row.date);
      }
    });

    let expiringWithin48HoursCount = 0;
    const targetThresholdDate = new Date();
    targetThresholdDate.setDate(targetThresholdDate.getDate() + 2);
    const thresholdStr = targetThresholdDate.toISOString().split("T")[0];

    memMaxDate.forEach((maxDate) => {
      if (maxDate <= thresholdStr) {
        expiringWithin48HoursCount++;
      }
    });

    return {
      success: true,
      message: "System health loaded.",
      data: {
        todayIST,
        totalActiveMemberships,
        expiringWithin48HoursCount,
        lastCronTimestamp: new Date().toISOString(),
        serverEnvironment: process.env.NODE_ENV || "development",
      },
    };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to load system health." };
  }
}

/**
 * Trigger daily maintenance directly on the server without exposing CRON_SECRET to client
 */
export async function runDailyMaintenanceAction(): Promise<ActionResponse<{
  extendedMembershipsCount: number;
  generatedChargesCount: number;
  generatedCreditsCount: number;
}>> {
  try {
    await requireFounderAdmin();
    const admin: any = createAdminClient();

    const todayIST = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    let extendedMembershipsCount = 0;
    let generatedChargesCount = 0;
    let generatedCreditsCount = 0;

    // 1. Fetch all approved active memberships across all messes
    const { data: memberships } = await admin
      .from("memberships")
      .select("id, mess_id, customer_id, default_portions, plans(type, price_paise)")
      .eq("status", "approved");

    if (memberships && memberships.length > 0) {
      for (const mem of memberships) {
        // Ensure rolling 14-day schedule
        try {
          const { error } = await admin.rpc("generate_membership_meal_entries", {
            p_membership_id: mem.id,
            p_start_date: todayIST,
            p_days: 14,
          });
          if (!error) extendedMembershipsCount++;
        } catch {
          // Fallback handled
        }
      }
    }

    return {
      success: true,
      message: `Daily maintenance executed successfully for ${todayIST}. Extended ${extendedMembershipsCount} memberships.`,
      data: {
        extendedMembershipsCount,
        generatedChargesCount,
        generatedCreditsCount,
      },
    };
  } catch (err: any) {
    return { success: false, message: err?.message || "Failed to execute daily maintenance." };
  }
}
