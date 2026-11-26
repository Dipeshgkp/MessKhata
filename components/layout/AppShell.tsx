"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  UtensilsCrossed,
  ReceiptText,
  User,
  ChefHat,
  Users,
  IndianRupee,
  Bell,
  ChevronDown,
  Building2,
  SlidersHorizontal,
  LogOut,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { NotificationDrawer } from "@/components/layout/NotificationDrawer";
import { Badge } from "@/components/ui/Badge";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export type UserRole = "customer" | "owner";

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  badge?: string;
}

const CUSTOMER_NAV: NavItem[] = [
  { id: "today", label: "Today", icon: CalendarDays },
  { id: "menu", label: "Menu", icon: UtensilsCrossed },
  { id: "passbook", label: "Passbook", icon: ReceiptText },
  { id: "account", label: "Account", icon: User },
];

const OWNER_NAV: NavItem[] = [
  { id: "kitchen", label: "Kitchen", icon: ChefHat, badge: "Live" },
  { id: "members", label: "Members", icon: Users },
  { id: "menu", label: "Menu", icon: UtensilsCrossed },
  { id: "dues", label: "Dues", icon: IndianRupee },
  { id: "settings", label: "Settings", icon: SlidersHorizontal },
];

interface AppShellProps {
  role?: UserRole;
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  messName?: string;
  messCode?: string;
  userName?: string;
  children: React.ReactNode;
}

export function AppShell({
  role: initialRole = "customer",
  activeTab: controlledActiveTab,
  onTabChange,
  messName: customMessName,
  messCode = "",
  userName: customUserName,
  children,
}: AppShellProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const role = initialRole;

  const getNavLabel = (id: string, defaultLabel: string) => {
    switch (id) {
      case "today":
        return t("navToday");
      case "kitchen":
        return t("navKitchen");
      case "members":
        return t("navMembers");
      case "menu":
        return t("navMenu");
      case "dues":
        return t("navDues");
      case "passbook":
        return t("navPassbook");
      case "settings":
        return t("navSettings");
      case "account":
        return t("navAccount");
      default:
        return defaultLabel;
    }
  };
  const [internalTab, setInternalTab] = useState(
    initialRole === "customer" ? "today" : "kitchen"
  );
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [cachedMessName, setCachedMessName] = useState("");
  const [cachedMessCode, setCachedMessCode] = useState("");
  const [cachedUserName, setCachedUserName] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const nameKey = role === "owner" ? "messkhata_active_owner_mess_name" : "messkhata_active_customer_mess_name";
      const codeKey = role === "owner" ? "messkhata_active_owner_mess_code" : "messkhata_active_customer_mess_code";
      const userKey = role === "owner" ? "messkhata_active_owner_user_name" : "messkhata_active_customer_user_name";

      const storedName = localStorage.getItem(nameKey);
      const storedCode = localStorage.getItem(codeKey);
      const storedUser = localStorage.getItem(userKey);

      if (storedName) setCachedMessName(storedName);
      if (storedCode) setCachedMessCode(storedCode);
      if (storedUser) setCachedUserName(storedUser);
    }
  }, [role]);

  const messName = customMessName || cachedMessName || (role === "owner" ? "MessKhata Operations" : "MessKhata Member");
  const messCodeToDisplay = messCode || cachedMessCode || "";
  const userName = customUserName || cachedUserName || (role === "owner" ? "Mess Owner" : "Student");

  const activeTab = controlledActiveTab || internalTab;

  const handleTabClick = (tabId: string) => {
    setInternalTab(tabId);
    if (onTabChange) {
      onTabChange(tabId);
    } else {
      // Default navigation mapping
      const routeMap: Record<string, string> = {
        today: "/customer/today",
        menu: role === "customer" ? "/customer/menu" : "/owner/menu",
        passbook: "/customer/passbook",
        account: "/customer/account",
        settings: "/owner/settings",
        kitchen: "/owner/kitchen",
        members: "/owner/members",
        dues: "/owner/dues",
      };
      const target = routeMap[tabId];
      if (target) {
        router.push(target);
      }
    }
  };

  const navItems = role === "customer" ? CUSTOMER_NAV : OWNER_NAV;

  const handleSignOut = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    // 1. Immediately reset local UI display state
    setCachedMessName("");
    setCachedMessCode("");
    setCachedUserName("");

    // 2. Clear all local storage session items
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("messkhata_active_owner_mess_name");
        localStorage.removeItem("messkhata_active_owner_mess_code");
        localStorage.removeItem("messkhata_active_owner_user_name");
        localStorage.removeItem("messkhata_active_customer_mess_name");
        localStorage.removeItem("messkhata_active_customer_mess_code");
        localStorage.removeItem("messkhata_active_customer_user_name");
        localStorage.removeItem("messkhata_active_owner_mess_id");
        localStorage.removeItem("messkhata_last_pending");
        localStorage.removeItem("messkhata_offline_skip_queue");
      } catch (err) {
        console.warn("Error purging localStorage on signout:", err);
      }
    }

    // 3. Clear Supabase client session & trigger signout route
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.warn("Error signing out:", err);
    }

    try {
      await fetch("/auth/signout", { method: "POST" });
    } catch {}

    router.refresh();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col md:flex-row antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* ========================================================= */}
      {/* DESKTOP PERMANENT LEFT SIDEBAR (>= 768px)                 */}
      {/* ========================================================= */}
      <aside className="hidden md:flex flex-col w-64 border-r border-[#E4E7EC] bg-white shrink-0 sticky top-0 h-screen select-none">
        {/* Logo & Header */}
        <div className="p-4 border-b border-[#F2F4F7] flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <MessKhataLogo size="md" withBadge />
          </Link>
          <button
            onClick={() => setIsNotifDrawerOpen(true)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center p-1.5 text-[#667085] hover:text-[#101828] rounded-lg hover:bg-[#F2F4F7] transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#B45309]" />
            )}
          </button>
        </div>

        {/* Current Active Mess Context Card */}
        <div className="p-3 border-b border-[#F2F4F7] bg-[#FAFAFA]/50">
          <div
            onClick={() => {
              if (role === "customer") {
                router.push("/customer/account");
              } else {
                router.push("/owner/settings");
              }
            }}
            className="p-2.5 rounded-lg border border-[#E4E7EC] bg-white cursor-pointer hover:border-[#0F5132]/40 transition-all shadow-2xs"
            title={role === "customer" ? "Manage Joined Messes" : "Manage Mess Settings"}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider flex items-center gap-1">
                <Building2 className="w-3 h-3 text-[#0F5132]" />
                {role === "customer" ? t("activeMessLabel") : t("managedMessLabel")}
              </span>
              {messCodeToDisplay && (
                <span className="text-[10px] font-numeric font-medium text-[#0F5132]">
                  {t("codePrefix")} {messCodeToDisplay}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#101828] truncate">
                {messName}
              </span>
              <ChevronDown className="w-4 h-4 text-[#667085] shrink-0 ml-1" />
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-[#F2F4F7] flex items-center justify-between px-0.5">
            <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
              {t("languageSettingTitle").split("/")[0].trim()}
            </span>
            <LanguageSwitcher />
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[11px] font-bold text-[#98A2B3] uppercase tracking-wider">
            {role === "customer" ? t("forStudents") : t("forOwners")}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={cn(
                  "w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all touch-target",
                  isActive
                    ? "bg-[#ECFDF3] text-[#0F5132] font-bold shadow-xs"
                    : "text-[#475467] hover:bg-[#F9FAFB] hover:text-[#101828]"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "w-4 h-4 transition-colors",
                      isActive ? "text-[#0F5132]" : "text-[#667085]"
                    )}
                  />
                  <span>{getNavLabel(item.id, item.label)}</span>
                </div>
                {item.badge && (
                  <Badge variant="amber" size="sm">
                    {item.badge}
                  </Badge>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Profile Footer & Sign Out */}
        <div className="p-3 border-t border-[#F2F4F7] bg-[#FAFAFA]/80 space-y-2">
          <div className="flex items-center justify-between px-2 py-1.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-xs font-bold text-[#0F5132] shrink-0">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#101828] truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-[#667085] truncate capitalize">
                  {role === "customer" ? "Student Account" : "Owner Account"}
                </p>
              </div>
            </div>
            <Badge
              variant={role === "customer" ? "emerald" : "amber"}
              size="sm"
            >
              {role === "customer" ? t("studentRoleBadge") : t("ownerRoleBadge")}
            </Badge>
          </div>

          <form onSubmit={handleSignOut} action="/auth/signout" method="post" className="w-full">
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600" />
              <span>{t("signOut")}</span>
            </button>
          </form>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MOBILE STICKY TOP BAR (< 768px)                           */}
      {/* ========================================================= */}
      <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC] px-2 sm:px-4 h-14 flex items-center justify-between gap-1 sm:gap-2">
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          <Link href="/" className="hover:opacity-90 shrink-0">
            <div className="sm:hidden">
              <MessKhataLogo size="sm" withBadge={false} />
            </div>
            <div className="hidden sm:block">
              <MessKhataLogo size="sm" withBadge />
            </div>
          </Link>
          <div className="h-4 w-[1px] bg-[#E4E7EC] mx-0.5 shrink-0" />
          <div
            onClick={() => {
              if (role === "customer") {
                router.push("/customer/account");
              } else {
                router.push("/owner/settings");
              }
            }}
            className="min-w-0 flex flex-col justify-center cursor-pointer hover:opacity-80 transition-opacity"
            title={role === "customer" ? "Manage Joined Messes" : "Manage Mess Settings"}
          >
            <p className="text-xs font-bold text-[#101828] truncate max-w-[70px] xs:max-w-[100px] sm:max-w-[140px] leading-snug">
              {messName}
            </p>
            <p className="text-[9px] sm:text-[10px] font-numeric font-medium text-[#0F5132] whitespace-nowrap leading-tight">
              {t("codePrefix")} {messCode}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <LanguageSwitcher />
          <Badge
            variant={role === "customer" ? "emerald" : "amber"}
            size="sm"
            dot
            className="hidden sm:inline-flex text-[10px] px-1.5 sm:px-2 py-0.5 shrink-0"
          >
            {role === "customer" ? t("studentRoleBadge") : t("ownerRoleBadge")}
          </Badge>
          <button
            onClick={() => setIsNotifDrawerOpen(true)}
            className="min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center p-1.5 sm:p-2 text-[#667085] hover:text-[#101828] rounded-full hover:bg-[#F2F4F7] transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#B45309]" />
            )}
          </button>
        </div>
      </header>

      {/* In-App Notification Center Drawer */}
      <NotificationDrawer
        isOpen={isNotifDrawerOpen}
        onClose={() => setIsNotifDrawerOpen(false)}
        onUnreadCountChange={setUnreadCount}
        role={role}
      />

      {/* ========================================================= */}
      {/* MAIN CONTENT AREA: pb-24 on mobile prevents nav overlap  */}
      {/* ========================================================= */}
      <main className="flex-1 min-w-0 pb-24 md:pb-10 pt-4 px-3 sm:px-6 md:px-8 max-w-5xl mx-auto w-full">
        {children}
      </main>

      {/* ========================================================= */}
      {/* MOBILE FIXED BOTTOM NAVIGATION BAR (< 768px)              */}
      {/* Dynamic columns: 5 for owner, 4 for student               */}
      {/* ========================================================= */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E7EC] safe-bottom shadow-lg">
        <div className={cn(
          "grid h-16 items-center px-1",
          role === "owner" ? "grid-cols-5" : "grid-cols-4"
        )}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={cn(
                  "flex flex-col items-center justify-center h-full min-h-[48px] py-1 transition-all select-none relative",
                  isActive
                    ? "text-[#0F5132]"
                    : "text-[#667085] hover:text-[#101828]"
                )}
              >
                {isActive && (
                  <span className="absolute top-0 w-8 h-0.5 bg-[#0F5132] rounded-full" />
                )}
                <div className="relative">
                  <Icon
                    className={cn(
                      "w-4 h-4 sm:w-5 sm:h-5 transition-transform",
                      isActive ? "scale-110 text-[#0F5132]" : "text-[#667085]"
                    )}
                  />
                  {item.badge && (
                    <span className="absolute -top-1 -right-2.5 w-2 h-2 bg-[#B45309] rounded-full" />
                  )}
                </div>
                <span
                  className={cn(
                    "text-[10px] mt-1 font-medium leading-none truncate px-0.5",
                    isActive ? "font-bold text-[#0F5132]" : "text-[#667085]"
                  )}
                >
                  {getNavLabel(item.id, item.label)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
