"use client";

import React from "react";
import Link from "next/link";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Card } from "@/components/ui/Card";

export function MessJoinSkeleton() {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="px-4 py-3.5 sm:px-6 border-b border-[#E4E7EC] bg-white sticky top-0 z-30">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <MessKhataLogo size="sm" withBadge />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSwitcher />
            <div className="h-6 w-24 bg-[#ECFDF3] rounded-full border border-[#A7F3D0] animate-pulse whitespace-nowrap shrink-0" />
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-6 pb-20 space-y-5">
        {/* Mess Header Card Skeleton */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="space-y-2">
            <div className="h-5 w-32 bg-emerald-100/70 rounded-full animate-pulse" />
            <div className="h-7 w-2/3 bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-4 w-1/2 bg-slate-100 rounded-md animate-pulse" />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#F2F4F7]">
            <div className="p-2.5 rounded-lg bg-[#F9FAFB] border border-[#E4E7EC] h-14 animate-pulse space-y-1.5">
              <div className="h-3 w-14 bg-slate-200 rounded" />
              <div className="h-4 w-24 bg-slate-300 rounded" />
            </div>
            <div className="p-2.5 rounded-lg bg-[#F9FAFB] border border-[#E4E7EC] h-14 animate-pulse space-y-1.5">
              <div className="h-3 w-20 bg-slate-200 rounded" />
              <div className="h-4 w-28 bg-emerald-200/70 rounded" />
            </div>
          </div>

          {/* Slots & Pricing Preview Skeleton */}
          <div className="space-y-2 pt-1">
            <div className="h-3.5 w-36 bg-slate-200 rounded animate-pulse" />
            <div className="space-y-2">
              <div className="p-3 rounded-lg border border-[#E4E7EC] bg-white h-12 flex items-center justify-between animate-pulse">
                <div className="space-y-1">
                  <div className="h-3.5 w-20 bg-slate-200 rounded" />
                  <div className="h-2.5 w-28 bg-slate-100 rounded" />
                </div>
                <div className="h-4 w-32 bg-emerald-100 rounded" />
              </div>
              <div className="p-3 rounded-lg border border-[#E4E7EC] bg-white h-12 flex items-center justify-between animate-pulse">
                <div className="space-y-1">
                  <div className="h-3.5 w-20 bg-slate-200 rounded" />
                  <div className="h-2.5 w-28 bg-slate-100 rounded" />
                </div>
                <div className="h-4 w-32 bg-emerald-100 rounded" />
              </div>
            </div>
          </div>
        </Card>

        {/* Join Form Card Skeleton */}
        <Card elevated className="p-5 sm:p-6 space-y-5">
          {/* Step 1: Plan Picker Skeleton */}
          <div className="space-y-2.5">
            <div className="h-4 w-44 bg-slate-200 rounded animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-4 rounded-xl border border-slate-200 bg-[#F9FAFB] h-24 animate-pulse space-y-2">
                <div className="h-3.5 w-28 bg-slate-300 rounded" />
                <div className="h-5 w-24 bg-emerald-200/80 rounded" />
                <div className="h-2.5 w-36 bg-slate-200 rounded" />
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-[#F9FAFB] h-24 animate-pulse space-y-2">
                <div className="h-3.5 w-28 bg-slate-300 rounded" />
                <div className="h-5 w-24 bg-emerald-200/80 rounded" />
                <div className="h-2.5 w-36 bg-slate-200 rounded" />
              </div>
            </div>
          </div>

          {/* Step 2: Slot Selection Skeleton */}
          <div className="space-y-2.5 pt-3 border-t border-[#F2F4F7]">
            <div className="h-4 w-52 bg-slate-200 rounded animate-pulse" />
            <div className="space-y-2">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F9FAFB] h-16 animate-pulse" />
              <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F9FAFB] h-16 animate-pulse" />
            </div>
          </div>

          {/* Submit Button Skeleton */}
          <div className="h-11 w-full bg-[#0F5132]/30 rounded-lg animate-pulse" />
        </Card>
      </main>
    </div>
  );
}
