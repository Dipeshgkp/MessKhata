"use client";

import { useEffect, useState, Suspense } from "react";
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
  }>({
    userEmail: "founder@messkhata.in",
    openTicketsCount: 0,
  });

  useEffect(() => {
    let isMounted = true;
    getAdminNavInfoAction().then((res) => {
      if (isMounted && res.success && res.data) {
        setNavInfo(res.data);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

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
