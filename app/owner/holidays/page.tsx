"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveOwnerMess, OwnerAuthContext } from "@/lib/domain/authGuards";
import {
  CalendarOff,
  Plus,
  Trash2,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Sparkles,
  Info,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { addMessHolidayAction } from "@/app/actions/ownerActions";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface HolidayItem {
  id: string;
  date: string; // YYYY-MM-DD
  slot: "ALL" | "LUNCH" | "DINNER";
  reason: string;
}

export default function OwnerHolidaysPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [authCtx, setAuthCtx] = useState<OwnerAuthContext | null>(null);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDate, setNewDate] = useState("2026-12-25");
  const [newSlot, setNewSlot] = useState<"ALL" | "LUNCH" | "DINNER">("ALL");
  const [newReason, setNewReason] = useState("");
  const [successAlert, setSuccessAlert] = useState("");
  const [activeMessId, setActiveMessId] = useState<string>("");

  useEffect(() => {
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then((ctx) => {
      if (!ctx) return;
      setAuthCtx(ctx);
      const resolvedId = ctx.activeMess.id;
      setActiveMessId(resolvedId);
      supabase
        .from("holidays")
        .select("id, date, reason, slot_id, meal_slots:slot_id(name)")
        .eq("mess_id", resolvedId)
        .order("date", { ascending: true })
        .then(({ data }) => {
          if (data && data.length > 0) {
            const mapped: HolidayItem[] = (data as any[]).map((h) => {
              let s: "ALL" | "LUNCH" | "DINNER" = "ALL";
              const slotName = h.meal_slots?.name?.toUpperCase();
              if (slotName === "LUNCH" || slotName === "DINNER") s = slotName;
              return {
                id: h.id,
                date: h.date,
                slot: s,
                reason: h.reason,
              };
            });
            setHolidays(mapped);
          } else {
            setHolidays([]);
          }
        });
    });
  }, [router]);

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate || !newReason.trim()) return;

    const res = await addMessHolidayAction({
      messId: activeMessId,
      date: newDate,
      slotName: newSlot !== "ALL" ? newSlot : undefined,
      reason: newReason.trim(),
    });

    const newItem: HolidayItem = {
      id: `h-${Date.now()}`,
      date: newDate,
      slot: newSlot,
      reason: newReason.trim(),
    };

    setHolidays((prev) => [newItem, ...prev]);
    setIsAddModalOpen(false);
    setNewReason("");
    setSuccessAlert(res.message || `Holiday added for ${newDate}. Auto-skip applied for all students.`);
    setTimeout(() => setSuccessAlert(""), 4000);
  };

  const handleDeleteHoliday = async (id: string) => {
    setHolidays((prev) => prev.filter((h) => h.id !== id));
    try {
      const supabase = createClient();
      await supabase.from("holidays").delete().eq("id", id);
    } catch (err) {
      console.warn("Delete holiday notice:", err);
    }
  };

  const handleQuickAdd = (reason: string, slot: "ALL" | "LUNCH" | "DINNER" = "ALL") => {
    setNewReason(reason);
    setNewSlot(slot);
    setIsAddModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/owner/settings"
              className="p-1.5 rounded-lg border border-[#D0D5DD] hover:bg-[#F2F4F7] text-[#344054] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <MessKhataLogo size="sm" withBadge />
              <span className="text-xs font-bold text-[#101828] hidden sm:inline-block">
                {t("holidaysTitle")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              {t("declareHoliday")}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 pb-20 space-y-6">
        {successAlert && (
          <Alert variant="success" onDismiss={() => setSuccessAlert("")}>
            {successAlert}
          </Alert>
        )}

        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              Mess Holidays &amp; Scheduled Closures
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
              Declare full-day or single-slot closures. On closed dates, students are charged ₹0 and kitchen prep is disabled.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Holiday
          </Button>
        </div>

        {/* Quick Presets Bar */}
        <Card className="p-4 bg-white border-[#E4E7EC] flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-[#475467]">Quick Holiday Presets:</span>
          <button
            type="button"
            onClick={() => handleQuickAdd("Diwali Festival Vacation (All Mess Closed)")}
            className="px-2.5 py-1 rounded-md bg-[#FEF3C7] text-[#B45309] font-medium border border-[#FDE68A] hover:bg-[#FDE68A] transition-colors"
          >
            Diwali Festival
          </button>
          <button
            type="button"
            onClick={() => handleQuickAdd("Holi / Dhuleti Holiday")}
            className="px-2.5 py-1 rounded-md bg-[#FEF3C7] text-[#B45309] font-medium border border-[#FDE68A] hover:bg-[#FDE68A] transition-colors"
          >
            Holi Vacation
          </button>
          <button
            type="button"
            onClick={() => handleQuickAdd("Weekly Kitchen Maintenance (Lunch Closed)", "LUNCH")}
            className="px-2.5 py-1 rounded-md bg-[#F2F4F7] text-[#344054] font-medium border border-[#E4E7EC] hover:bg-[#E4E7EC] transition-colors"
          >
            Kitchen Maintenance
          </button>
        </Card>

        {/* Holidays List */}
        <Card elevated className="overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#F2F4F7] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarOff className="w-4 h-4 text-[#B45309]" />
              <h3 className="text-sm font-bold text-[#101828]">
                Scheduled Closures ({holidays.length})
              </h3>
            </div>
            <span className="text-xs text-[#667085]">Auto-Applied To Ledger</span>
          </div>

          <div className="divide-y divide-[#F2F4F7]">
            {holidays.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#667085]">
                No scheduled holidays. Your mess is open on all configured schedule days.
              </div>
            ) : (
              holidays.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F9FAFB] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex flex-col items-center justify-center text-[#B45309] shrink-0 font-numeric leading-none">
                      <span className="text-[10px] font-bold uppercase">
                        {new Date(item.date).toLocaleDateString("en-IN", { month: "short" })}
                      </span>
                      <span className="text-sm font-black mt-0.5">
                        {new Date(item.date).getDate()}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#101828]">
                          {item.reason}
                        </h4>
                        <Badge
                          variant={item.slot === "ALL" ? "amber" : "neutral"}
                          size="sm"
                        >
                          {item.slot === "ALL"
                            ? "Full Day Off"
                            : `${item.slot} Slot Off`}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#475467] font-numeric mt-0.5">
                        Date: {item.date} • Zero charges debited to student accounts
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteHoliday(item.id)}
                    className="p-2 text-[#667085] hover:text-[#B42318] hover:bg-[#FEF3F2] rounded-lg transition-colors self-end sm:self-center"
                    title="Remove Holiday"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>
      </main>

      {/* Add Holiday Modal */}
      <BottomSheet
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Declare Mess Closure / Holiday"
        description="Students will see this closure in their app. No late meal skips or food cooked."
      >
        <form onSubmit={handleAddHoliday} className="space-y-4">
          <Input
            label="Closure Date"
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            required
          />

          <Select
            label="Which Slot is Closed?"
            value={newSlot}
            onChange={(e) => setNewSlot(e.target.value as any)}
            options={[
              { value: "ALL", label: "Full Day (All Lunch & Dinner Slots Closed)" },
              { value: "LUNCH", label: "Lunch Only Closed (Dinner will be served)" },
              { value: "DINNER", label: "Dinner Only Closed (Lunch will be served)" },
            ]}
          />

          <Input
            label="Reason for Closure"
            placeholder="e.g. Diwali Festival / Sunday Kitchen Cleaning"
            value={newReason}
            onChange={(e) => setNewReason(e.target.value)}
            required
            autoFocus
          />

          <div className="p-3 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#78350F] flex items-start gap-2">
            <Info className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <span>
              All registered student accounts will automatically have ₹0 debited on this date.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setIsAddModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg">
              Confirm Closure
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
