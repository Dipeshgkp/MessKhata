"use client";

import { useState } from "react";
import {
  AdminSystemHealthStats,
  runDailyMaintenanceAction,
} from "@/app/actions/adminActions";
import {
  Activity,
  Play,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Server,
  Calendar,
  ShieldCheck,
  RefreshCw,
  Check,
} from "lucide-react";

interface SystemHealthClientProps {
  initialStats: AdminSystemHealthStats;
}

export function SystemHealthClient({ initialStats }: SystemHealthClientProps) {
  const [stats, setStats] = useState<AdminSystemHealthStats>(initialStats);
  const [isRunning, setIsRunning] = useState(false);
  const [maintenanceResult, setMaintenanceResult] = useState<{
    success: boolean;
    message: string;
    extendedMembershipsCount?: number;
  } | null>(null);

  const handleRunMaintenance = async () => {
    setIsRunning(true);
    setMaintenanceResult(null);

    const res = await runDailyMaintenanceAction();
    setIsRunning(false);

    if (res.success && res.data) {
      setMaintenanceResult({
        success: true,
        message: res.message,
        extendedMembershipsCount: res.data.extendedMembershipsCount,
      });
      // Optimistically update stats
      setStats((prev) => ({
        ...prev,
        expiringWithin48HoursCount: 0,
        lastCronTimestamp: new Date().toISOString(),
      }));
    } else {
      setMaintenanceResult({
        success: false,
        message: res.message || "Failed to execute maintenance.",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 Health Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* IST Clock */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>IST Date Synced</span>
            <Clock className="w-4 h-4 text-emerald-800" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 font-mono">{stats.todayIST}</div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Asia/Kolkata Clock
          </div>
        </div>

        {/* Active Memberships */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Active Members</span>
            <Activity className="w-4 h-4 text-blue-700" />
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {stats.totalActiveMemberships} Active
          </div>
          <p className="text-xs text-slate-500">Across all onboarded messes</p>
        </div>

        {/* 14-Day Rolling Buffer */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Rolling Schedule</span>
            <Calendar className="w-4 h-4 text-purple-700" />
          </div>
          <div className="text-xl font-extrabold text-slate-900">
            {stats.expiringWithin48HoursCount > 0 ? (
              <span className="text-amber-700 font-bold">
                {stats.expiringWithin48HoursCount} Expiring
              </span>
            ) : (
              <span className="text-emerald-700 font-bold">14 Days Buffer</span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {stats.expiringWithin48HoursCount > 0
              ? "Needs rolling maintenance run"
              : "All active members scheduled"}
          </p>
        </div>

        {/* Server Node Env */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Environment</span>
            <Server className="w-4 h-4 text-slate-600" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 capitalize font-mono">
            {stats.serverEnvironment}
          </div>
          <div className="text-xs text-slate-500">Node runtime with Edge SSR</div>
        </div>
      </div>

      {/* Manual Trigger Banner Card */}
      <div className="bg-gradient-to-br from-emerald-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-md space-y-5">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-800/80 text-emerald-200 border border-emerald-700">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Platform Maintenance Runner</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            Trigger 14-Day Rolling Schedule & Billing
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Generates the next 14 days of default meal entries for all approved student memberships,
            enforces mess holiday skips, and executes nightly khata adjustments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="button"
            onClick={handleRunMaintenance}
            disabled={isRunning}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg hover:shadow-emerald-500/20 transition-all disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Running Daily Maintenance...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Run Daily Maintenance Now</span>
              </>
            )}
          </button>

          {stats.lastCronTimestamp && (
            <p className="text-xs text-slate-400">
              Last executed:{" "}
              {new Date(stats.lastCronTimestamp).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          )}
        </div>

        {/* Maintenance execution feedback */}
        {maintenanceResult && (
          <div
            className={`p-4 rounded-xl border text-sm flex items-start gap-3 mt-4 ${
              maintenanceResult.success
                ? "bg-emerald-950/80 border-emerald-700 text-emerald-200"
                : "bg-rose-950/80 border-rose-700 text-rose-200"
            }`}
          >
            {maintenanceResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold">
                {maintenanceResult.success ? "Success" : "Maintenance Notice"}
              </p>
              <p className="text-xs mt-0.5">{maintenanceResult.message}</p>
            </div>
          </div>
        )}
      </div>

      {/* Cron API Reference Details */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Automated Production Cron Configuration</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          In production on Vercel or cloud VPS, you can invoke the automated maintenance worker via
          HTTP GET or POST with the Bearer authorization header:
        </p>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 space-y-1">
          <p className="text-slate-400"># Production Crontab / GitHub Actions / Vercel Cron:</p>
          <p className="text-emerald-900 font-bold">
            GET https://messkhata.in/api/cron/daily-billing
          </p>
          <p className="text-slate-500">Authorization: Bearer CRON_SECRET</p>
        </div>
      </div>
    </div>
  );
}
