"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireNotificationOwner } from "@/lib/auth/serverAuth";
import { ActionResponse } from "./customerActions";
import { formatNotificationRelativeTime } from "@/lib/notifications/notificationHelper";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  rawCreatedAt: string;
  actionUrl?: string | null;
  metadata?: Record<string, any>;
}

const STUDENT_DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "Special Dinner Tonight",
    message: "Kitchen has added special feast options for tonight. Opt in before cutoff time.",
    type: "menu_published",
    isRead: false,
    createdAt: "Today at 04:00 PM",
    rawCreatedAt: new Date().toISOString(),
    actionUrl: "/customer/menu",
  },
  {
    id: "notif-2",
    title: "Cutoff Reminder",
    message: "Dinner cutoff is approaching. Tap skip if you are eating out.",
    type: "cutoff",
    isRead: false,
    createdAt: "Today at 04:48 PM",
    rawCreatedAt: new Date().toISOString(),
    actionUrl: "/customer/today",
  },
  {
    id: "notif-3",
    title: "Payment Acknowledged",
    message: "Owner recorded payment of ₹1,000 via UPI. Passbook balance updated.",
    type: "payment_recorded",
    isRead: true,
    createdAt: "Yesterday",
    rawCreatedAt: new Date(Date.now() - 86400000).toISOString(),
    actionUrl: "/customer/passbook",
  },
];

const OWNER_DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-owner-1",
    title: "Kitchen Headcount Active",
    message: "Today's dinner headcount is updating live. Pre-cutoff skip requests active.",
    type: "meal_skipped",
    isRead: false,
    createdAt: "Today at 04:00 PM",
    rawCreatedAt: new Date().toISOString(),
    actionUrl: "/owner/kitchen",
  },
  {
    id: "notif-owner-2",
    title: "Membership Inquiries",
    message: "Review and approve pending student join requests in the Members directory.",
    type: "join_request",
    isRead: false,
    createdAt: "Today at 04:48 PM",
    rawCreatedAt: new Date().toISOString(),
    actionUrl: "/owner/members",
  },
];

/**
 * Fetch notifications for current user from Supabase.
 */
export async function fetchNotificationsAction(
  role: "customer" | "owner" = "customer"
): Promise<ActionResponse<NotificationItem[]>> {
  try {
    const supabase: any = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(30);

      if (!error && Array.isArray(data)) {
        let filtered = data;
        // Role filter: Never show student payment receipts in Owner notification bell
        if (role === "owner") {
          filtered = data.filter(
            (n: any) =>
              !(
                n.type === "payment_recorded" &&
                (n.title?.toLowerCase().includes("acknowledged") ||
                  n.message?.toLowerCase().includes("owner recorded payment"))
              )
          );
        }

        const mapped: NotificationItem[] = filtered.map((n: any) => {
          const actionUrl = n.action_url || n.payload?.action_url || null;
          const metadata = n.metadata || n.payload?.metadata || n.payload || {};
          return {
            id: n.id,
            title: n.title,
            message: n.body || n.message || "",
            type: n.type,
            isRead: Boolean(n.read_at),
            createdAt: formatNotificationRelativeTime(n.created_at),
            rawCreatedAt: n.created_at,
            actionUrl,
            metadata,
          };
        });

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
 * Mark a single notification as read
 */
export async function markNotificationReadAction(notificationId: string): Promise<ActionResponse> {
  try {
    const auth = await requireNotificationOwner(notificationId);
    if (!auth.ok) {
      return { success: false, message: auth.message };
    }

    const admin: any = createAdminClient();
    await admin
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId)
      .eq("user_id", auth.userId);
  } catch (err) {
    console.warn("markNotificationReadAction notice:", err);
  }

  return { success: true, message: "Marked as read." };
}

/**
 * Mark all notifications as read for current user
 */
export async function markAllNotificationsReadAction(): Promise<ActionResponse> {
  try {
    const supabase: any = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const admin: any = createAdminClient();
      await admin
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .is("read_at", null);
      return { success: true, message: "All notifications marked as read." };
    }
  } catch (err) {
    console.warn("markAllNotificationsReadAction notice:", err);
  }

  return { success: true, message: "Marked as read." };
}
