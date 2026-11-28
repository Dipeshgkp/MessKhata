"use client";

import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  UserPlus,
  UtensilsCrossed,
  RotateCcw,
  Layers,
  PauseCircle,
  IndianRupee,
  CheckCircle2,
  XCircle,
  ChefHat,
  CalendarOff,
  ArrowRight,
  X,
  ReceiptText,
} from "lucide-react";
import {
  NotificationItem,
  fetchNotificationsAction,
  markNotificationReadAction,
  markAllNotificationsReadAction,
} from "@/app/actions/notificationActions";
import {
  formatNotificationRelativeTime,
  getLocalizedNotification,
} from "@/lib/notifications/notificationHelper";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface NotificationBellProps {
  role?: "customer" | "owner";
  className?: string;
  size?: "sm" | "md";
}

export function NotificationBell({
  role = "customer",
  className,
  size = "md",
}: NotificationBellProps) {
  const router = useRouter();
  const { language, t } = useLanguage();

  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Prevent body scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetchNotificationsAction(role);
      if (res.success && res.data) {
        setNotifications(res.data);
        const unread = res.data.filter((n) => !n.isRead).length;
        setUnreadCount(unread);
      }
    } catch (err) {
      console.warn("Error fetching notifications:", err);
    }
  }, [role]);

  // Initial fetch and Realtime subscription
  useEffect(() => {
    loadNotifications();

    let channel: any = null;
    try {
      const supabase = createClient();
      channel = supabase
        .channel(`realtime-notifications-${role}-${Date.now()}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
          },
          (payload) => {
            const row = payload.new as any;
            if (row) {
              const newItem: NotificationItem = {
                id: row.id,
                type: row.type,
                title: row.title,
                message: row.body || row.message || "",
                actionUrl: row.payload?.action_url || row.action_url || null,
                isRead: Boolean(row.read_at),
                createdAt: formatNotificationRelativeTime(row.created_at),
                rawCreatedAt: row.created_at,
                metadata: row.payload || {},
              };
              setNotifications((prev) => [newItem, ...prev.filter((n) => n.id !== row.id)]);
              setUnreadCount((c) => c + 1);
            }
            loadNotifications();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "notifications",
          },
          () => {
            loadNotifications();
          }
        )
        .subscribe();
    } catch (err) {
      console.warn("Supabase Realtime subscription notice:", err);
    }

    return () => {
      if (channel) {
        try {
          const supabase = createClient();
          supabase.removeChannel(channel);
        } catch {}
      }
    };
  }, [loadNotifications, role]);

  // When opening drawer, re-fetch for fresh data
  const handleOpen = () => {
    setIsOpen(true);
    setLoading(true);
    loadNotifications().finally(() => setLoading(false));
  };

  const handleMarkAsRead = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    await markNotificationReadAction(id);
  };

  const handleMarkAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    await markAllNotificationsReadAction();
  };

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      markNotificationReadAction(item.id).catch(() => {});
    }

    if (item.actionUrl) {
      setIsOpen(false);
      router.push(item.actionUrl);
    }
  };

  // Helper for Category Icon & Colors
  const getCategoryMeta = (type: string) => {
    switch (type) {
      case "join_request":
        return {
          icon: <UserPlus className="w-4 h-4 text-sky-700" />,
          pillClass: "bg-sky-50 border-sky-200 text-sky-800",
          label: language === "hi" ? "जुड़ना" : language === "mr" ? "सामील" : "Join",
        };
      case "meal_skipped":
        return {
          icon: <UtensilsCrossed className="w-4 h-4 text-rose-700" />,
          pillClass: "bg-rose-50 border-rose-200 text-rose-800",
          label: language === "hi" ? "खाना रद्द" : language === "mr" ? "जेवण रद्द" : "Skip",
        };
      case "meal_unskipped":
        return {
          icon: <RotateCcw className="w-4 h-4 text-emerald-700" />,
          pillClass: "bg-emerald-50 border-emerald-200 text-emerald-800",
          label: language === "hi" ? "रद्द वापस" : language === "mr" ? "पूर्ववत" : "Unskip",
        };
      case "portion_changed":
        return {
          icon: <Layers className="w-4 h-4 text-purple-700" />,
          pillClass: "bg-purple-50 border-purple-200 text-purple-800",
          label: language === "hi" ? "खुराक" : language === "mr" ? "आहार" : "Diet",
        };
      case "pause_declared":
        return {
          icon: <PauseCircle className="w-4 h-4 text-amber-700" />,
          pillClass: "bg-amber-50 border-amber-200 text-amber-800",
          label: language === "hi" ? "छुट्टी" : language === "mr" ? "सुट्टी" : "Pause",
        };
      case "payment_claimed":
      case "payment_claim":
        return {
          icon: <IndianRupee className="w-4 h-4 text-emerald-700" />,
          pillClass: "bg-emerald-50 border-emerald-200 text-emerald-800",
          label: language === "hi" ? "भुगतान दावा" : language === "mr" ? "पेमेंट दावा" : "Claim",
        };
      case "payment_recorded":
        return {
          icon: <IndianRupee className="w-4 h-4 text-emerald-700" />,
          pillClass: "bg-emerald-50 border-emerald-200 text-emerald-800",
          label: language === "hi" ? "भुगतान" : language === "mr" ? "पेमेंट" : "Payment",
        };
      case "membership_approved":
        return {
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-700" />,
          pillClass: "bg-emerald-50 border-emerald-200 text-emerald-800",
          label: language === "hi" ? "स्वीकृत" : language === "mr" ? "मंजूर" : "Approved",
        };
      case "membership_rejected":
        return {
          icon: <XCircle className="w-4 h-4 text-rose-700" />,
          pillClass: "bg-rose-50 border-rose-200 text-rose-800",
          label: language === "hi" ? "अस्वीकृत" : language === "mr" ? "नाकारले" : "Declined",
        };
      case "menu_published":
        return {
          icon: <ChefHat className="w-4 h-4 text-emerald-700" />,
          pillClass: "bg-emerald-50 border-emerald-200 text-emerald-800",
          label: language === "hi" ? "मेन्यू" : language === "mr" ? "मेनू" : "Menu",
        };
      case "holiday_declared":
        return {
          icon: <CalendarOff className="w-4 h-4 text-amber-700" />,
          pillClass: "bg-amber-50 border-amber-200 text-amber-800",
          label: language === "hi" ? "छुट्टी" : language === "mr" ? "सुट्टी" : "Holiday",
        };
      case "monthly_bill_due":
        return {
          icon: <ReceiptText className="w-4 h-4 text-emerald-700" />,
          pillClass: "bg-emerald-50 border-emerald-200 text-emerald-800",
          label: language === "hi" ? "मासिक बिल" : language === "mr" ? "मासिक बिल" : "Bill",
        };
      case "monthly_bills_generated":
        return {
          icon: <ReceiptText className="w-4 h-4 text-amber-700" />,
          pillClass: "bg-amber-50 border-amber-200 text-amber-800",
          label: language === "hi" ? "बिल संग्रह" : language === "mr" ? "बिल संकलन" : "Bills",
        };
      default:
        return {
          icon: <Bell className="w-4 h-4 text-slate-600" />,
          pillClass: "bg-slate-50 border-slate-200 text-slate-700",
          label: language === "hi" ? "सूचना" : language === "mr" ? "सूचना" : "Notice",
        };
    }
  };

  return (
    <>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={handleOpen}
        className={cn(
          "relative flex items-center justify-center text-[#667085] hover:text-[#101828] rounded-lg hover:bg-[#F2F4F7] transition-colors touch-target",
          size === "sm" ? "h-9 w-9 p-1.5" : "min-h-[44px] min-w-[44px] p-2",
          className
        )}
        aria-label={t("notificationsTitle")}
        title={t("notificationsTitle")}
      >
        <Bell className={cn(size === "sm" ? "w-4 h-4 sm:w-5 sm:h-5" : "w-5 h-5")} />

        {/* Live Unread Badge: Hidden completely when unreadCount === 0 */}
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-[#B45309] text-[10px] font-black text-white font-numeric leading-none shadow-xs ring-2 ring-white animate-in zoom-in-50 duration-200">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Center Modal / Drawer Portaled to document.body */}
      {isOpen && mounted && createPortal(
        <div
          className="fixed inset-0 portal-backdrop flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150"
          style={{ zIndex: 99999 }}
        >
          {/* Backdrop click to close */}
          <div
            className="fixed inset-0"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* Notification Center Dialog */}
          <div
            role="dialog"
            aria-modal="true"
            className="relative portal-dialog w-full max-w-md max-h-[85vh] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col animate-in zoom-in-95 duration-150 text-left"
            style={{ zIndex: 100000 }}
          >
            {/* Header */}
            <div className="flex items-start justify-between p-4 sm:p-5 border-b border-slate-100 shrink-0 sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {language === "hi"
                    ? "सूचना केंद्र"
                    : language === "mr"
                    ? "सूचना केंद्र"
                    : "Notification Center"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-normal">
                  {unreadCount > 0
                    ? language === "hi"
                      ? `आपके पास ${unreadCount} नई सूचनाएं हैं।`
                      : language === "mr"
                      ? `आपल्याकडे ${unreadCount} न वाचलेल्या सूचना आहेत.`
                      : `You have ${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}.`
                    : t("allCaughtUp")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors -mr-1 shrink-0 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content & Action Bar */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3.5 max-w-full">
              {/* Header Action Bar */}
              {unreadCount > 0 && (
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t("recentAlerts")}
                  </span>
                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    className="text-xs font-bold text-[#0F5132] hover:underline flex items-center gap-1.5 min-h-[36px] py-1 px-2 rounded-md hover:bg-emerald-50 transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>{t("markAllAsRead")}</span>
                  </button>
                </div>
              )}

              {/* Notifications List */}
              <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-0.5 scrollbar-thin">
                {notifications.length === 0 ? (
                  <div className="py-12 px-4 text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                      <Bell className="w-6 h-6 stroke-[1.5]" />
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {t("noNotifications")}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      {t("allCaughtUp")}
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => {
                    const category = getCategoryMeta(item.type);
                    const localized = getLocalizedNotification(item, language);
                    const relativeTime = formatNotificationRelativeTime(
                      item.rawCreatedAt,
                      language
                    );

                    return (
                      <div
                        key={item.id}
                        onClick={() => handleItemClick(item)}
                        className={cn(
                          "p-3.5 rounded-xl border transition-all text-xs cursor-pointer select-none",
                          item.isRead
                            ? "bg-white border-slate-200 hover:bg-slate-50"
                            : "bg-emerald-50/50 border-emerald-200 hover:bg-emerald-50/80 shadow-2xs"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          {/* Category Icon Badge + Title */}
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div
                              className={cn(
                                "w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5",
                                category.pillClass
                              )}
                            >
                              {category.icon}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={cn(
                                    "text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider",
                                    category.pillClass
                                  )}
                                >
                                  {category.label}
                                </span>
                                {!item.isRead && (
                                  <span className="w-2 h-2 rounded-full bg-[#0F5132] shrink-0" />
                                )}
                              </div>

                              <h4 className="font-bold text-sm text-slate-900 mt-1 leading-snug">
                                {localized.title}
                              </h4>
                            </div>
                          </div>

                          {/* Read status / Mark as Read Button */}
                          {!item.isRead && (
                            <button
                              type="button"
                              onClick={(e) => handleMarkAsRead(e, item.id)}
                              className="p-1.5 text-[#0F5132] hover:bg-emerald-100 rounded-md transition-colors shrink-0 touch-target cursor-pointer"
                              title={language === "hi" ? "पढ़ा हुआ चिन्हित करें" : "Mark as read"}
                              aria-label="Mark as read"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {/* Localized Body Message */}
                        <p className="mt-2 text-xs text-slate-700 leading-relaxed pl-10">
                          {localized.message}
                        </p>

                        {/* Footer: Timestamp & Action Link Prompt */}
                        <div className="mt-2.5 pl-10 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="flex items-center gap-1 font-numeric">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {relativeTime}
                          </span>

                          {item.actionUrl && (
                            <span className="text-[#0F5132] font-semibold flex items-center gap-0.5 hover:underline">
                              <span>
                                {language === "hi"
                                  ? "देखें"
                                  : language === "mr"
                                  ? "पहा"
                                  : "View"}
                              </span>
                              <ArrowRight className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
