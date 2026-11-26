"use client";

import { useEffect, useState } from "react";
import {
  AdminSystemHealthStats,
  getAdminSystemHealthAction,
} from "@/app/actions/adminActions";
import { SystemHealthClient } from "@/components/admin/SystemHealthClient";
import { Activity } from "lucide-react";

export default function AdminSystemPage() {
  const [stats, setStats] = useState<AdminSystemHealthStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    getAdminSystemHealthAction().then((res) => {
      if (isMounted) {
        if (res.success && res.data) {
          setStats(res.data);
        }
        setIsLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-800" />
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Health & Cron</h1>
          </div>
          <p className="text-sm text-slate-500">
            Monitor rolling 14-day meal schedule buffer, trigger daily maintenance, and inspect server operations.
          </p>
        </div>
      </div>

      {isLoading || !stats ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-white rounded-xl border border-slate-200 animate-pulse" />
            ))}
          </div>
          <div className="h-56 bg-slate-900 rounded-2xl animate-pulse" />
        </div>
      ) : (
        <SystemHealthClient initialStats={stats} />
      )}
    </div>
  );
}
