"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  LifeBuoy,
  UserX,
  Activity,
  LogOut,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";

interface AdminNavProps {
  userEmail: string;
  openTicketsCount: number;
}

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/messes", label: "Messes", icon: Store, exact: false },
  { href: "/admin/support", label: "Support", icon: LifeBuoy, exact: false, badgeKey: "tickets" },
  { href: "/admin/deletions", label: "DPDP Queue", icon: UserX, exact: false },
  { href: "/admin/system", label: "System Health", icon: Activity, exact: false },
];

export function AdminNav({ userEmail, openTicketsCount }: AdminNavProps) {
  const pathname = usePathname();

  const isItemActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* 1. DESKTOP SIDEBAR (>= 1024px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:border-r lg:border-slate-200 lg:bg-white lg:z-30">
        {/* Brand header */}
        <div className="flex items-center gap-3 px-6 h-16 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-emerald-800 flex items-center justify-center text-white shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900 tracking-tight">MessKhata</span>
              <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                FOUNDER
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">Super Admin Console</p>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = isItemActive(item.href, item.exact);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-emerald-800 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? "text-white" : "text-slate-500"}`} />
                  <span>{item.label}</span>
                </div>
                {item.badgeKey === "tickets" && openTicketsCount > 0 && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      active ? "bg-white text-emerald-900" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {openTicketsCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer info & links */}
        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Signed in as Founder
            </p>
            <p className="text-xs font-semibold text-slate-800 truncate mt-0.5" title={userEmail}>
              {userEmail}
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </Link>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="text-xs font-medium text-rose-600 hover:text-rose-700 flex items-center gap-1 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* 2. MOBILE TOPBAR & HORIZONTAL TAB STRIP (< 1024px) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200">
        {/* Top Mini-Header */}
        <div className="flex items-center justify-between px-4 h-14 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-800 flex items-center justify-center text-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm tracking-tight">Admin Console</span>
            <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
              FOUNDER
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <span>Site</span>
            </Link>
            <form action="/auth/signout" method="post">
              <button type="submit" className="text-xs font-medium text-rose-600 flex items-center gap-1">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Horizontal Scrollable Tabs */}
        <div className="px-2 py-2 overflow-x-auto whitespace-nowrap scrollbar-none flex gap-1.5 bg-slate-50">
          {navItems.map((item) => {
            const active = isItemActive(item.href, item.exact);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                  active
                    ? "bg-emerald-800 text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badgeKey === "tickets" && openTicketsCount > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      active ? "bg-white text-emerald-900" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {openTicketsCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </header>
    </>
  );
}
