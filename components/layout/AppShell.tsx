"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { NotificationDrawer } from "@/components/layout/NotificationDrawer";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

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
  messCode = "ANNAP1",
  userName: customUserName,
  children,
}: AppShellProps) {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>(initialRole);
  const [internalTab, setInternalTab] = useState(
    initialRole === "customer" ? "today" : "kitchen"
  );
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);

  const messName = customMessName || (role === "owner" ? "Annapurna Tiffin & Mess" : "Annapurna Tiffin & Mess");
  const userName = customUserName || (role === "owner" ? "Ramesh Patil" : "Rahul Sharma");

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

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col md:flex-row antialiased overflow-x-hidden">
      {/* ========================================================= */}
      {/* DESKTOP SIDEBAR (>= 768px): Fixed 240px Left Navigation   */}
      {/* ========================================================= */}
      <aside className="hidden md:flex flex-col w-60 border-r border-[#E4E7EC] bg-white h-screen sticky top-0 shrink-0 z-30 select-none">
        {/* Brand Header */}
        <div className="h-16 px-5 border-b border-[#F2F4F7] flex items-center justify-between">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <MessKhataLogo size="sm" withBadge />
          </Link>
          <button
            onClick={() => setIsNotifDrawerOpen(true)}
            className="relative p-2 rounded-lg text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828] transition-colors"
            title="Notifications"
            aria-label="View notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#B42318] ring-2 ring-white" />
            )}
          </button>
        </div>

        {/* Mess Selector & Switcher */}
        <div className="p-3 border-b border-[#F2F4F7]">
          <div
            onClick={() => {
              if (role === "customer") {
                router.push("/customer/account");
              } else {
                router.push("/owner/settings");
              }
            }}
            className="p-2.5 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] hover:bg-[#F2F4F7] cursor-pointer transition-colors"
            title={role === "customer" ? "Manage Joined Messes in Account" : "Manage Mess Configuration in Settings"}
          >
            <div className="flex items-center justify-between text-xs text-[#667085] mb-1 font-medium">
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-[#0F5132]" />
                Active Mess
              </span>
              <span className="font-numeric font-semibold text-[#0F5132]">
                {messCode}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#101828] truncate">
                {messName}
              </span>
              <ChevronDown className="w-4 h-4 text-[#667085] shrink-0 ml-1" />
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[11px] font-bold text-[#98A2B3] uppercase tracking-wider">
            {role === "customer" ? "Student App" : "Kitchen Operations"}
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
                  <span>{item.label}</span>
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

        {/* Role Toggle Switch & User Footer */}
        <div className="p-3 border-t border-[#F2F4F7] space-y-2 bg-[#FAFAFA]/80">
          <button
            onClick={() => {
              const newRole = role === "customer" ? "owner" : "customer";
              setRole(newRole);
              setInternalTab(newRole === "customer" ? "today" : "kitchen");
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white text-xs font-semibold text-[#344054] hover:bg-[#F2F4F7] transition-colors"
          >
            <span className="flex items-center gap-2 whitespace-nowrap">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F5132]" />
              Switch to {role === "customer" ? "Owner Mode" : "Student Mode"}
            </span>
            <Badge
              variant={role === "customer" ? "emerald" : "amber"}
              size="sm"
            >
              {role === "customer" ? "Student" : "Owner"}
            </Badge>
          </button>

          <div className="flex items-center justify-between px-2 py-1.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-xs font-bold text-[#0F5132] shrink-0">
                {userName.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#101828] truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-[#667085] truncate capitalize">
                  {role} Account
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MOBILE STICKY TOP BAR (< 768px)                           */}
      {/* ========================================================= */}
      <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <Link href="/" className="hover:opacity-90">
            <MessKhataLogo size="sm" withBadge />
          </Link>
          <div className="h-4 w-[1px] bg-[#E4E7EC] mx-1" />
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
            <p className="text-xs font-bold text-[#101828] truncate max-w-[115px] leading-snug">
              {messName}
            </p>
            <p className="text-[10px] font-numeric font-medium text-[#0F5132] whitespace-nowrap leading-tight">
              Code: {messCode}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Badge
            variant={role === "customer" ? "emerald" : "amber"}
            size="sm"
            dot
            onClick={() => {
              const newRole = role === "customer" ? "owner" : "customer";
              setRole(newRole);
              setInternalTab(newRole === "customer" ? "today" : "kitchen");
            }}
            className="cursor-pointer text-[10px] px-2 py-0.5"
          >
            {role === "customer" ? "Student" : "Owner"}
          </Badge>
          <button
            onClick={() => setIsNotifDrawerOpen(true)}
            className="p-2 text-[#667085] hover:text-[#101828] rounded-full hover:bg-[#F2F4F7] transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#B45309]" />
            )}
          </button>
        </div>
      </header>

      {/* In-App Notification Center Drawer */}
      <NotificationDrawer
        isOpen={isNotifDrawerOpen}
        onClose={() => setIsNotifDrawerOpen(false)}
        onUnreadCountChange={setUnreadCount}
      />

      {/* ========================================================= */}
      {/* MAIN CONTENT AREA: pb-24 on mobile prevents nav overlap  */}
      {/* ========================================================= */}
      <main className="flex-1 min-w-0 pb-24 md:pb-10 pt-4 px-3 sm:px-6 md:px-8 max-w-5xl mx-auto w-full">
        {children}
      </main>

      {/* ========================================================= */}
      {/* MOBILE FIXED BOTTOM NAVIGATION BAR (< 768px)              */}
      {/* 48px touch targets, safe-area padding                     */}
      {/* ========================================================= */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E7EC] safe-bottom shadow-lg">
        <div className="grid grid-cols-4 h-16 items-center px-1">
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
                      "w-5 h-5 transition-transform",
                      isActive ? "scale-110 text-[#0F5132]" : "text-[#667085]"
                    )}
                  />
                  {item.badge && (
                    <span className="absolute -top-1 -right-2.5 w-2 h-2 bg-[#B45309] rounded-full" />
                  )}
                </div>
                <span
                  className={cn(
                    "text-[11px] mt-1 font-medium leading-none",
                    isActive ? "font-bold text-[#0F5132]" : "text-[#667085]"
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
