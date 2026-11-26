"use client";

import { useEffect, useState, Suspense } from "react";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { getAdminNavInfoAction } from "@/app/actions/adminActions";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [navInfo, setNavInfo] = useState<{
    userEmail: string;
    openTicketsCount: number;
  } | null>(null);
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  useEffect(() => {
    let isMounted = true;
    getAdminNavInfoAction().then((res) => {
      if (isMounted) {
        if (res.success && res.data) {
          setNavInfo(res.data);
        } else {
          setIsUnauthorized(true);
        }
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  if (isUnauthorized) {
    notFound();
  }

  if (!navInfo) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin" />
          <span>Verifying Founder Credentials...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Suspense fallback={<div className="h-14 lg:h-full lg:w-64 lg:fixed bg-white border-r border-slate-200" />}>
        <AdminNav userEmail={navInfo.userEmail} openTicketsCount={navInfo.openTicketsCount} />
      </Suspense>
      <div className="flex-1 lg:pl-64 flex flex-col">
        <Suspense
          fallback={
            <div className="p-8 text-center text-slate-400 text-sm">
              Loading Founder Console...
            </div>
          }
        >
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </Suspense>
      </div>
    </div>
  );
}
