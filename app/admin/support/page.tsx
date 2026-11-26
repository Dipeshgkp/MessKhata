"use client";

import { useEffect, useState } from "react";
import {
  AdminSupportTicketItem,
  getAdminSupportTicketsAction,
} from "@/app/actions/adminActions";
import { SupportDeskClient } from "@/components/admin/SupportDeskClient";
import { LifeBuoy } from "lucide-react";

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<AdminSupportTicketItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    getAdminSupportTicketsAction().then((res) => {
      if (isMounted) {
        if (res.success && res.data) {
          setTickets(res.data);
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
            <LifeBuoy className="w-5 h-5 text-emerald-800" />
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Support & Grievance Desk
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Handle user inquiries, billing disputes, hygiene complaints, and record resolution notes.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-10 bg-slate-200/60 rounded-lg w-1/2 animate-pulse" />
          <div className="h-96 bg-white rounded-xl border border-slate-200 animate-pulse" />
        </div>
      ) : (
        <SupportDeskClient initialTickets={tickets} />
      )}
    </div>
  );
}
