"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveCustomerMembership } from "@/lib/domain/authGuards";
import {
  CalendarDays,
  ReceiptText,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CalendarOff,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatPaise } from "@/lib/domain/currency";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { getTodayIST } from "@/lib/utils/date";
import { cn } from "@/lib/utils";

type DayStatus = "eaten" | "skipped" | "holiday" | "expected" | "none";

interface CalendarDayRecord {
  dayNum: number;
  dateStr: string;
  status: DayStatus;
  lunchStatus?: "eaten" | "skipped" | "holiday" | "expected";
  dinnerStatus?: "eaten" | "skipped" | "holiday" | "expected";
  amountPaise: number;
  note?: string;
}

// Generate November 2026 data (30 days, starts on Sunday)
function generateNovember2026(): CalendarDayRecord[] {
  const todayIST = getTodayIST();
  const todayDayNum = parseInt(todayIST.split("-")[2], 10);
  const days: CalendarDayRecord[] = [];
  for (let i = 1; i <= 30; i++) {
    const dayPadded = String(i).padStart(2, "0");
    const dateStr = `2026-11-${dayPadded}`;

    let status: DayStatus = "none";
    let amountPaise = 0;
    let lunchStatus: DayStatus = "none";
    let dinnerStatus: DayStatus = "none";
    let note = "";

    if (i === 1 || i === 2) {
      status = "holiday";
      lunchStatus = "holiday";
      dinnerStatus = "holiday";
      note = "Diwali Festival Closure";
    } else if (i === 4 || i === 11 || i === 18 || i === 24) {
      status = "skipped";
      lunchStatus = "eaten";
      dinnerStatus = "skipped";
      amountPaise = 8000;
      note = "Dinner skipped before cutoff";
    } else if (i < todayDayNum) {
      status = "eaten";
      lunchStatus = "eaten";
      dinnerStatus = "eaten";
      amountPaise = 16000; // 2 meals * ₹80
    } else if (i === todayDayNum) {
      status = "expected";
      lunchStatus = "eaten";
      dinnerStatus = "expected";
      amountPaise = 8000;
      note = "Dinner scheduled tonight";
    } else {
      status = "expected";
      lunchStatus = "expected";
      dinnerStatus = "expected";
      amountPaise = 16000;
    }

    days.push({
      dayNum: i,
      dateStr,
      status,
      lunchStatus,
      dinnerStatus,
      amountPaise,
      note,
    });
  }
  return days;
}

function CustomerCalendarContent() {
  const router = useRouter();
  const { t } = useLanguage();
  const days = generateNovember2026();
  const [calendarDays, setCalendarDays] = useState<CalendarDayRecord[]>(days);
  const todayStr = getTodayIST();
  const [selectedDay, setSelectedDay] = useState<CalendarDayRecord>(
    () => days.find((d) => d.dateStr === todayStr) || days[days.length - 1]
  );

  // Running totals
  const [totalEatenMeals, setTotalEatenMeals] = useState(0);
  const [totalSkips, setTotalSkips] = useState(0);
  const [totalSpendPaise, setTotalSpendPaise] = useState(0);
  const [activeMessName, setActiveMessName] = useState("");
  const [activeMessCode, setActiveMessCode] = useState("");
  const [activeUserName, setActiveUserName] = useState("");

  useEffect(() => {
    const supabase = createClient();
    resolveCustomerMembership(supabase, router).then(async (authCtx) => {
      if (!authCtx) return;

      setActiveMessName(authCtx.activeMembership.messName);
      setActiveMessCode(authCtx.activeMembership.messCode);
      setActiveUserName(authCtx.profile.fullName);

      const activeMemId = authCtx.activeMembership.id;
      const { data } = await supabase
        .from("meal_entries")
        .select("date, status, price_paise_snapshot, override_note")
        .eq("membership_id", activeMemId)
        .gte("date", "2026-11-01")
        .lte("date", "2026-11-30");

      if (data && data.length > 0) {
        const eaten = (data as any[]).filter((d) => d.status === "eaten").length;
        const skipped = (data as any[]).filter((d) => d.status === "skipped").length;
        const spend = (data as any[])
          .filter((d) => d.status === "eaten")
          .reduce((sum, d) => sum + (d.price_paise_snapshot || 8000), 0);

        setTotalEatenMeals(eaten);
        setTotalSkips(skipped);
        setTotalSpendPaise(spend);
      }
    });
  }, [router]);

  return (
    <AppShell
      role="customer"
      activeTab="passbook"
      messName={activeMessName}
      messCode={activeMessCode}
      userName={activeUserName}
    >
      <div className="space-y-4 max-w-lg mx-auto w-full">
        {/* Month Header & Running Metrics */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#101828] tracking-tight">
              Monthly Khata Calendar
            </h1>
            <p className="text-xs text-[#475467]">
              Every plate recorded with exact ₹0.01 precision
            </p>
          </div>
          <Badge variant="emerald" size="sm" className="whitespace-nowrap shrink-0">
            November 2026
          </Badge>
        </div>

        {/* Running Monthly Metric Bar */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <Card className="p-3 bg-white">
            <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block">
              {t("mealsEatenCount")}
            </span>
            <p className="text-base sm:text-lg font-black font-numeric text-[#101828] mt-0.5">
              {totalEatenMeals}
            </p>
          </Card>

          <Card className="p-3 bg-white">
            <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block">
              {t("skipsSavedCount")}
            </span>
            <p className="text-base sm:text-lg font-black font-numeric text-[#0F5132] mt-0.5">
              {totalSkips}
            </p>
          </Card>

          <Card className="p-3 bg-white">
            <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block">
              {t("totalDue")}
            </span>
            <p className="text-base sm:text-lg font-black font-numeric text-[#0F5132] mt-0.5">
              {formatPaise(totalSpendPaise)}
            </p>
          </Card>
        </div>

        {/* Monthly Calendar Grid */}
        <Card elevated className="p-3.5 sm:p-5 space-y-3">
          {/* Weekday Labels (Mon - Sun) */}
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#667085] pb-2 border-b border-[#F2F4F7]">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>

          {/* Grid of Days */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {/* 6 empty cells for Sunday 1st start offset */}
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={`empty-${i}`} className="h-14 sm:h-16 rounded-lg bg-transparent" />
            ))}

            {days.map((day) => {
              const isSelected = selectedDay.dayNum === day.dayNum;
              const isToday = day.dayNum === 26;

              return (
                <button
                  key={day.dayNum}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={cn(
                    "h-14 sm:h-16 p-1 rounded-xl border flex flex-col justify-between items-center transition-all select-none touch-target relative",
                    isSelected
                      ? "ring-2 ring-[#0F5132] bg-[#ECFDF3] border-[#0F5132] shadow-xs"
                      : "bg-white border-[#E4E7EC] hover:bg-[#F9FAFB]",
                    isToday && "font-black"
                  )}
                >
                  <div className="w-full flex items-center justify-between text-[11px] px-0.5">
                    <span
                      className={cn(
                        "font-numeric",
                        isToday ? "text-[#0F5132] font-black" : "text-[#101828]"
                      )}
                    >
                      {day.dayNum}
                    </span>
                    {isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0F5132]" />
                    )}
                  </div>

                  {/* Status Badge per Day */}
                  <div className="w-full mt-auto">
                    {day.status === "eaten" && (
                      <span className="w-full block text-[9px] font-bold text-[#0F5132] bg-[#ECFDF3] border border-[#A7F3D0] rounded py-0.2 leading-tight">
                        Eaten
                      </span>
                    )}
                    {day.status === "skipped" && (
                      <span className="w-full block text-[9px] font-bold text-[#B45309] bg-[#FEF3C7] border border-[#FDE68A] rounded py-0.2 leading-tight">
                        Skip
                      </span>
                    )}
                    {day.status === "holiday" && (
                      <span className="w-full block text-[9px] font-bold text-[#667085] bg-[#F2F4F7] border border-[#EAECF0] rounded py-0.2 leading-tight">
                        Off
                      </span>
                    )}
                    {day.status === "expected" && (
                      <span className="w-full block text-[9px] font-bold text-[#175CD3] bg-[#EFF8FF] border border-[#B2DDFF] rounded py-0.2 leading-tight">
                        Plan
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Selected Day Audit Details Card */}
        <Card elevated className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-2.5">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#0F5132]" />
              <h3 className="text-sm font-bold text-[#101828]">
                Audit for {selectedDay.dateStr}
              </h3>
            </div>
            <span className="text-xs font-bold font-numeric text-[#0F5132]">
              {selectedDay.amountPaise > 0
                ? formatPaise(selectedDay.amountPaise)
                : "₹0 Charged"}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            {/* Lunch Row */}
            <div className="flex items-center justify-between p-2.5 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC]">
              <div>
                <span className="font-bold text-[#101828] block">Lunch Slot</span>
                <span className="text-[#667085] text-[11px]">Serving: 12:30 PM</span>
              </div>
              <Badge
                variant={
                  selectedDay.lunchStatus === "eaten"
                    ? "emerald"
                    : selectedDay.lunchStatus === "skipped"
                    ? "danger"
                    : "neutral"
                }
                size="sm"
              >
                {selectedDay.lunchStatus?.toUpperCase()}
              </Badge>
            </div>

            {/* Dinner Row */}
            <div className="flex items-center justify-between p-2.5 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC]">
              <div>
                <span className="font-bold text-[#101828] block">Dinner Slot</span>
                <span className="text-[#667085] text-[11px]">Serving: 07:30 PM</span>
              </div>
              <Badge
                variant={
                  selectedDay.dinnerStatus === "eaten"
                    ? "emerald"
                    : selectedDay.dinnerStatus === "skipped"
                    ? "danger"
                    : "neutral"
                }
                size="sm"
              >
                {selectedDay.dinnerStatus?.toUpperCase()}
              </Badge>
            </div>

            {selectedDay.note && (
              <p className="text-[11px] text-[#475467] italic pt-1">
                Note: {selectedDay.note}
              </p>
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

export default function CustomerCalendarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] p-8 text-center text-xs text-[#667085]">
          Loading calendar...
        </div>
      }
    >
      <CustomerCalendarContent />
    </Suspense>
  );
}
