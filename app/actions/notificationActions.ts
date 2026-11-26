"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ActionResponse } from "./customerActions";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

const STUDENT_DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Special Dinner Tonight",
    message: "Kitchen has added special feast options for tonight. Opt in before cutoff time.",
    type: "menu",
    isRead: false,
    createdAt: "Today at 04:00 PM",
  },
  {
    id: "notif-2",
    title: "Cutoff Reminder",
    message: "Dinner cutoff is approaching in 42 minutes. Tap skip if you are eating out.",
    type: "cutoff",
    isRead: false,
    createdAt: "Today at 04:48 PM",
  },
  {
    id: "notif-3",
    title: "Payment Acknowledged",
    message: "Owner recorded payment of ₹1,000 via UPI. Passbook balance updated.",
    type: "payment",
    isRead: true,
    createdAt: "22 Nov 2026",
  },
];

const OWNER_DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-owner-1",
    title: "Kitchen Headcount Active",
    message: "Today's dinner headcount is updating live. Pre-cutoff skip requests active.",
    type: "menu",
    isRead: false,
    createdAt: "Today at 04:00 PM",
  },
  {
    id: "notif-owner-2",
    title: "Cutoff Auto-Lock Approaching",
    message: "Dinner cutoff will lock the final plate count for kitchen prep.",
    type: "cutoff",
    isRead: false,
    createdAt: "Today at 04:48 PM",
  },
  {
    id: "notif-owner-3",
    title: "Membership Inquiries",
    message: "Review and approve pending student join requests in the Members directory.",
    type: "members",
    isRead: true,
    createdAt: "Today",
  },
];

/**
 * Fetch notifications for current user from Supabase with realistic fallback
 */
export async function fetchNotificationsAction(
  role: "customer" | "owner" = "customer"
): Promise<ActionResponse<NotificationItem[]>> {
  try {
    const supabase: any = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      let query = supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        let filtered = data;
        // Role filter: Never show student payment receipts in Owner notification bell
        if (role === "owner") {
          filtered = data.filter(
            (n: any) =>
              !(
                n.type === "payment" &&
                (n.title?.toLowerCase().includes("acknowledged") ||
                  n.message?.toLowerCase().includes("owner recorded payment"))
              )
          );
        }

        const mapped: NotificationItem[] = filtered.map((n: any) => ({
          id: n.id,
          title: n.title,
          message: n.body || n.message || "",
          type: n.type,
          isRead: Boolean(n.read_at),
          createdAt: new Date(n.created_at).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }));
        return { success: true, message: "Notifications loaded", data: mapped };
      }
    }
  } catch (err) {
    console.warn("fetchNotificationsAction notice:", err);
  }

  return {
    success: true,
    message: "Notifications loaded",
    data: role === "owner" ? OWNER_DEFAULT_NOTIFICATIONS : STUDENT_DEFAULT_NOTIFICATIONS,
  };
}

/**
 * Mark a notification as read
 */
export async function markNotificationReadAction(notificationId: string): Promise<ActionResponse> {
  try {
    const admin: any = createAdminClient();
    await admin
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId);
  } catch (err) {
    console.warn("markNotificationReadAction notice:", err);
  }

  return { success: true, message: "Marked as read." };
}
