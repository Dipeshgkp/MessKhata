"use client";

import React, { useState, useEffect } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  Sparkles,
  UtensilsCrossed,
  Receipt,
  AlertCircle,
  X,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  NotificationItem,
  fetchNotificationsAction,
  markNotificationReadAction,
} from "@/app/actions/notificationActions";

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onUnreadCountChange?: (count: number) => void;
  role?: "customer" | "owner";
}

export function NotificationDrawer({
  isOpen,
  onClose,
  onUnreadCountChange,
  role = "customer",
}: NotificationDrawerProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetchNotificationsAction(role).then((res) => {
        setLoading(false);
        if (res.success && res.data) {
          setNotifications(res.data);
          const unread = res.data.filter((n) => !n.isRead).length;
          if (onUnreadCountChange) onUnreadCountChange(unread);
        }
      });
    }
  }, [isOpen, onUnreadCountChange]);

  const handleMarkAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    await markNotificationReadAction(id);
    const unread = notifications.filter((n) => n.id !== id && !n.isRead).length;
    if (onUnreadCountChange) onUnreadCountChange(unread);
  };

  const handleMarkAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    for (const n of notifications) {
      if (!n.isRead) {
        await markNotificationReadAction(n.id);
      }
    }
    if (onUnreadCountChange) onUnreadCountChange(0);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Notification Center"
      description={
        unreadCount > 0
          ? `You have ${unreadCount} unread message${unreadCount > 1 ? "s" : ""}.`
          : "All caught up! No unread notifications."
      }
    >
      <div className="space-y-4">
        {unreadCount > 0 && (
          <div className="flex items-center justify-between pb-2 border-b border-[#F2F4F7]">
            <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">
              Recent Alerts
            </span>
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              className="text-xs font-bold text-[#0F5132] hover:underline flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all as read
            </button>
          </div>
        )}

        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 rounded-xl border transition-all text-xs ${
                item.isRead
                  ? "bg-white border-[#E4E7EC] text-[#475467]"
                  : "bg-[#ECFDF3]/40 border-[#A7F3D0] text-[#101828] shadow-xs"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      item.isRead ? "bg-[#D0D5DD]" : "bg-[#0F5132]"
                    }`}
                  />
                  <h4 className="font-bold text-sm text-[#101828]">
                    {item.title}
                  </h4>
                </div>

                {!item.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkAsRead(item.id)}
                    className="p-1 text-[#0F5132] hover:bg-[#ECFDF3] rounded transition-colors"
                    title="Mark as read"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="mt-1.5 text-xs text-[#344054] leading-relaxed">
                {item.message}
              </p>

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#667085]">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {item.createdAt}
                </span>
                <Badge
                  variant={
                    item.type === "menu"
                      ? "amber"
                      : item.type === "payment"
                      ? "emerald"
                      : "neutral"
                  }
                  size="sm"
                >
                  {item.type.toUpperCase()}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </BottomSheet>
  );
}
