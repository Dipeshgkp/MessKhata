"use client";

import { useEffect, useState } from "react";
import { AdminMessItem, getAdminMessesAction } from "@/app/actions/adminActions";
import { MessDirectoryClient } from "@/components/admin/MessDirectoryClient";
import { Store } from "lucide-react";

export default function AdminMessesPage() {
  const [messes, setMesses] = useState<AdminMessItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    getAdminMessesAction().then((res) => {
      if (isMounted) {
        if (res.success && res.data) {
          setMesses(res.data);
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
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-emerald-800" />
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Mess Directory</h1>
          </div>
          <p className="text-sm text-slate-500">
            Monitor, verify, toggle discovery, and manage administrative status across all onboarded messes.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-10 bg-slate-200/60 rounded-lg w-1/2 animate-pulse" />
          <div className="h-96 bg-white rounded-xl border border-slate-200 animate-pulse" />
        </div>
      ) : (
        <MessDirectoryClient initialMesses={messes} />
      )}
    </div>
  );
}
