"use client";

import { useEffect, useState } from "react";
import {
  AdminDeletionQueueItem,
  getAdminDeletionQueueAction,
} from "@/app/actions/adminActions";
import { DeletionQueueClient } from "@/components/admin/DeletionQueueClient";
import { UserX } from "lucide-react";

export default function AdminDeletionsPage() {
  const [queue, setQueue] = useState<AdminDeletionQueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    getAdminDeletionQueueAction().then((res) => {
      if (isMounted) {
        if (res.success && res.data) {
          setQueue(res.data);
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
            <UserX className="w-5 h-5 text-emerald-800" />
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              DPDP Erasure & Archive Queue
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Audit user right-to-be-forgotten requests, verify settled dues, and execute compliance erasures.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-20 bg-amber-50 rounded-xl border border-amber-200 animate-pulse" />
          <div className="h-80 bg-white rounded-xl border border-slate-200 animate-pulse" />
        </div>
      ) : (
        <DeletionQueueClient initialQueue={queue} />
      )}
    </div>
  );
}
