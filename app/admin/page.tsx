"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AdminOverviewMetrics,
  getAdminOverviewMetricsAction,
} from "@/app/actions/adminActions";
import {
  Store,
  Users,
  Utensils,
  IndianRupee,
  LifeBuoy,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Globe,
  Lock,
  Loader2,
} from "lucide-react";

export default function AdminOverviewPage() {
  const [metrics, setMetrics] = useState<AdminOverviewMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    getAdminOverviewMetricsAction().then((res) => {
      if (isMounted) {
        if (res.success && res.data) {
          setMetrics(res.data);
        }
        setIsLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const formatINR = (paise: number) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-10 bg-slate-200/60 rounded-lg w-1/3 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white rounded-xl border border-slate-200 p-5 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-white rounded-xl border border-slate-200 p-5 animate-pulse" />
          <div className="h-64 bg-white rounded-xl border border-slate-200 p-5 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Welcome & IST Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Platform Overview</h1>
          <p className="text-sm text-slate-500">
            Real-time multi-tenant operations across all verified & onboarded messes.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            IST Live Synchronized
          </span>
          <Link
            href="/admin/system"
            className="text-xs font-medium text-slate-600 hover:text-emerald-800 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-sm hover:bg-slate-50 transition-colors"
          >
            System Health →
          </Link>
        </div>
      </div>

      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Messes */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Messes
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center">
              <Store className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900">
              {metrics?.totalMesses || 0}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              <span className="text-emerald-700 font-semibold">
                {metrics?.activeMesses || 0} Active
              </span>
              <span>•</span>
              <span className="text-slate-400">
                {metrics?.unpublishedMesses || 0} Draft/Suspended
              </span>
            </div>
          </div>
          <Link
            href="/admin/messes"
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 flex items-center gap-1 pt-1 border-t border-slate-100"
          >
            Manage Messes <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Card 2: Students / Customers */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Students Enrolled
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900">
              {metrics?.totalStudents || 0}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              <span className="text-blue-700 font-semibold">
                {metrics?.approvedStudents || 0} Approved
              </span>
              <span>•</span>
              <span className="text-amber-600 font-semibold">
                {metrics?.pendingStudents || 0} Pending
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-400 pt-1 border-t border-slate-100">
            Across all active memberships
          </div>
        </div>

        {/* Card 3: Today's Meals (IST) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Today&apos;s Meals (IST)
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900">
              {(metrics?.todayMealsExpected || 0) + (metrics?.todayMealsEaten || 0)}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              <span className="text-emerald-700 font-semibold">
                {metrics?.todayMealsEaten || 0} Eaten
              </span>
              <span>•</span>
              <span className="text-slate-500 font-medium">
                {metrics?.todayMealsExpected || 0} Expected
              </span>
              <span>•</span>
              <span className="text-rose-600 font-semibold">
                {metrics?.todayMealsSkipped || 0} Skipped
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-400 pt-1 border-t border-slate-100">
            Calculated on server-side IST date
          </div>
        </div>

        {/* Card 4: Platform Khata Volume & Tickets */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Khata Volume
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-800 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900">
              {formatINR(metrics?.totalKhataVolumePaise || 0)}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              {metrics && metrics.openSupportTicketsCount > 0 ? (
                <span className="text-amber-700 font-semibold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {metrics.openSupportTicketsCount} Support Tickets Open
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  0 Tickets Pending
                </span>
              )}
            </div>
          </div>
          <Link
            href="/admin/support"
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 flex items-center gap-1 pt-1 border-t border-slate-100"
          >
            Open Support Desk <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Two Column Layout: Recent Messes & Recent Support Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Recent Mess Signups */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-emerald-800" />
              <h2 className="font-bold text-slate-900 text-sm">Recent Mess Registrations</h2>
            </div>
            <Link
              href="/admin/messes"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View All ({metrics?.totalMesses || 0}) →
            </Link>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {!metrics?.recentMesses || metrics.recentMesses.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No messes registered on the platform yet.
              </div>
            ) : (
              metrics.recentMesses.slice(0, 5).map((mess) => (
                <div
                  key={mess.id}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/messes/${mess.id}`}
                        className="font-semibold text-sm text-slate-900 hover:text-emerald-800 hover:underline"
                      >
                        {mess.name}
                      </Link>
                      {mess.isVerified && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          <ShieldCheck className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-[11px] bg-slate-100 px-1 rounded">
                        {mess.joinCode}
                      </span>
                      <span>•</span>
                      <span>slug: {mess.slug}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        {mess.isPublic ? (
                          <span className="text-emerald-700 flex items-center gap-0.5">
                            <Globe className="w-3 h-3" /> Public
                          </span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-0.5">
                            <Lock className="w-3 h-3" /> Invite-only
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        mess.isPublished
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {mess.isPublished ? "Active" : "Suspended"}
                    </span>
                    <Link
                      href={`/admin/messes/${mess.id}`}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                      title="Inspect Mess"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Recent Support & Grievance Tickets */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <LifeBuoy className="w-4 h-4 text-emerald-800" />
              <h2 className="font-bold text-slate-900 text-sm">Grievance & Support Desk</h2>
            </div>
            <Link
              href="/admin/support"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Open Desk ({metrics?.openSupportTicketsCount || 0} Open) →
            </Link>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {!metrics?.recentTickets || metrics.recentTickets.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No support tickets submitted yet.
              </div>
            ) : (
              metrics.recentTickets.slice(0, 5).map((ticket) => (
                <div
                  key={ticket.id}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1 max-w-[70%]">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-700">
                        #{ticket.ticketCode}
                      </span>
                      <span className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                        {ticket.category}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {ticket.subject}
                    </p>
                    <p className="text-xs text-slate-500">
                      From <span className="font-medium text-slate-700">{ticket.fullName}</span> •{" "}
                      {new Date(ticket.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                        ticket.status === "open"
                          ? "bg-amber-100 text-amber-800"
                          : ticket.status === "in_progress"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {ticket.status === "in_progress"
                        ? "In Progress"
                        : ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
                    </span>
                    <Link
                      href="/admin/support"
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
