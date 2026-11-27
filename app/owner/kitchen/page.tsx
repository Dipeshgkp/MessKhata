"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import {
  ChefHat,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Plus,
  Share2,
  RotateCcw,
  Users,
  IndianRupee,
  UtensilsCrossed,
  Printer,
  FileText,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Edit2,
  CalendarDays,
  CalendarOff,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { OwnerSetupChecklist } from "@/components/owner/OwnerSetupChecklist";
import { CookSlipModal } from "@/components/owner/CookSlipModal";
import { WalkInModal } from "@/components/owner/WalkInModal";
import { OverrideModal } from "@/components/owner/OverrideModal";
import { formatPaise } from "@/lib/domain/currency";
import { formatTimeRange12h } from "@/lib/utils/timeFormat";
import { getMealCutoffStatus } from "@/lib/domain/cutoff";
import {
  KitchenMealRecord,
  calculateKitchenKPIs,
  KitchenHeadcountKPIs,
} from "@/lib/domain/kitchen";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { getTodayIST, addDaysIST, formatDatePartsIST } from "@/lib/utils/date";
import { getActiveOwnerMessId } from "@/lib/domain/ownerHelper";
import { resolveOwnerMess, OwnerAuthContext } from "@/lib/domain/authGuards";
import {
  recordKitchenOverrideAction,
  recordWalkInMealAction,
  updateMealStatusAction,
  bulkUpdateMealStatusAction,
} from "@/app/actions/ownerActions";

function KitchenDashboardContent() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [ownerCtx, setOwnerCtx] = useState<OwnerAuthContext | null>(null);

  const getSlotLabel = (slot: string) => {
    if (slot === "Morning") return language === "hi" ? "सुबह का नाश्ता" : language === "mr" ? "सकाळचा नाश्ता" : "Morning";
    if (slot === "Lunch") return language === "hi" ? "दोपहर का खाना" : language === "mr" ? "दुपारचे जेवण" : "Lunch";
    if (slot === "Dinner") return language === "hi" ? "रात का खाना" : language === "mr" ? "रात्रीचे जेवण" : "Dinner";
    return slot;
  };

  // Date & Slot state
  const [selectedDate, setSelectedDate] = useState(() => getTodayIST());
  const [selectedSlot, setSelectedSlot] = useState<string>("Lunch");
  const [activeSlots, setActiveSlots] = useState<{ id: string; name: string; startTime: string; endTime: string }[]>([]);
  const [menuSummary, setMenuSummary] = useState<string>("");
  const [specialMenuInfo, setSpecialMenuInfo] = useState<{
    isSpecial: boolean;
    specialPriceRupees?: number;
    specialLabel?: string;
  }>({ isSpecial: false });
  const [isMounted, setIsMounted] = useState(false);

  // Fetch live attendance data for given date and slot
  const fetchAttendance = React.useCallback(async (targetDateStr: string, slotName: string, messId: string) => {
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("meal_entries")
        .select("id, date, status, price_paise_snapshot, override_note, is_special_opt_in, special_choice, portion_type_id, membership_id, slot_id, meal_slots:slot_id(name), memberships(status, customer_id, default_portions, profiles:customer_id(full_name, phone))")
        .eq("mess_id", messId)
        .eq("date", targetDateStr)
        .limit(1000);

      if (data && data.length > 0) {
        const liveMeals: KitchenMealRecord[] = (data as any[])
          .filter((entry) => {
            if (entry.meal_slots?.name && entry.meal_slots.name.toLowerCase() !== slotName.toLowerCase()) {
              return false;
            }
            if (!entry.membership_id) return true;
            const memStatus = entry.memberships?.status;
            return memStatus !== "pending" && memStatus !== "left";
          })
          .map((entry, idx) => {
            const isWalkIn = !entry.membership_id;
            let walkInName = "Walk-in Guest";
            if (isWalkIn && entry.override_note) {
              const match = entry.override_note.match(/Walk-in Guest \(([^,]+)/);
              if (match) walkInName = match[1];
            }

            const specialChoice = (entry.special_choice as "paneer" | "chicken") ||
              (entry.override_note?.toLowerCase().includes("chicken") ? "chicken" :
               entry.override_note?.toLowerCase().includes("paneer") ? "paneer" : null);

            const isSpecial = Boolean(
              specialChoice ||
              entry.is_special_opt_in ||
              (entry.price_paise_snapshot && entry.price_paise_snapshot > 8000) ||
              (entry.override_note && entry.override_note.toLowerCase().includes("special"))
            );

            let portion: "HALF" | "FULL" | "CUSTOM" = "FULL";
            if (entry.override_note && entry.override_note.includes("HALF")) {
              portion = "HALF";
            } else if (entry.override_note && entry.override_note.includes("FULL")) {
              portion = "FULL";
            } else if (entry.memberships?.default_portions?.[slotName] === "Half Diet") {
              portion = "HALF";
            } else if (entry.price_paise_snapshot && entry.price_paise_snapshot < 8000 && !isSpecial) {
              portion = "HALF";
            } else {
              portion = "FULL";
            }

            return {
              id: entry.id,
              name: isWalkIn ? walkInName : (entry.memberships?.profiles?.full_name || `Member ${idx + 1}`),
              phone: isWalkIn ? "Walk-in Guest" : (entry.memberships?.profiles?.phone || ""),
              portion,
              isSpecial,
              isSpecialOptIn: isSpecial,
              specialChoice,
              status: entry.status || "expected",
              pricePaise: entry.price_paise_snapshot || (portion === "HALF" ? 6000 : 8000),
              isWalkIn,
              overrideNote: entry.override_note || undefined,
            };
          });
        setMeals(liveMeals);
      } else {
        setMeals([]);
      }

      // Fetch published menu for cook slip
      const { data: menuData } = await supabase
        .from("menus")
        .select("items, is_special, special_price, special_price_paise, special_label, meal_slots!inner(name)")
        .eq("mess_id", messId)
        .eq("date", targetDateStr);

      if (menuData && menuData.length > 0) {
        const match = (menuData as any[]).find((m) => m.meal_slots?.name?.toLowerCase() === slotName.toLowerCase());
        if (match) {
          if (match.items && match.items.length > 0) {
            setMenuSummary(match.items.join(", "));
          } else {
            setMenuSummary("");
          }
          const isSpecial = !!match.is_special;
          const price = match.special_price != null ? Number(match.special_price) : (match.special_price_paise ? match.special_price_paise / 100 : 120);
          setSpecialMenuInfo({
            isSpecial,
            specialPriceRupees: isSpecial ? price : undefined,
            specialLabel: match.special_label,
          });
        } else {
          setMenuSummary("");
          setSpecialMenuInfo({ isSpecial: false });
        }
      } else {
        setMenuSummary("");
        setSpecialMenuInfo({ isSpecial: false });
      }
    } catch (err) {
      console.warn("Failed to fetch live kitchen attendance:", err);
    }
  }, []);

  // 1. Initial auth & slot setup effect
  useEffect(() => {
    setIsMounted(true);
    const supabase = createClient();

    resolveOwnerMess(supabase, router).then(async (ctx) => {
      if (!ctx) return;
      setOwnerCtx(ctx);
      const activeMessId = ctx.activeMess.id;

      // Fetch active meal slots for this mess to render tabs dynamically
      const { data: dbSlots } = await supabase
        .from("meal_slots")
        .select("id, name, start_time, end_time")
        .eq("mess_id", activeMessId)
        .eq("is_active", true)
        .order("start_time", { ascending: true });

      if (dbSlots && dbSlots.length > 0) {
        const loadedSlots = dbSlots.map((s: any) => ({
          id: s.id,
          name: s.name,
          startTime: (s.start_time || "12:30").substring(0, 5),
          endTime: (s.end_time || "14:30").substring(0, 5),
        }));
        setActiveSlots(loadedSlots);
        setSelectedSlot((current) => {
          if (current && loadedSlots.some((s) => s.name.toLowerCase() === current.toLowerCase())) {
            return current;
          }
          return loadedSlots[0].name;
        });
      }
    });
  }, [router]);

  // 2. Fetch attendance on date or slot changes
  useEffect(() => {
    if (!ownerCtx?.activeMess.id) return;
    fetchAttendance(selectedDate, selectedSlot, ownerCtx.activeMess.id);
  }, [selectedDate, selectedSlot, ownerCtx?.activeMess.id, fetchAttendance]);

  // 3. Supabase Realtime live subscriptions for meal_entries and memberships
  useEffect(() => {
    if (!ownerCtx?.activeMess.id) return;
    const activeMessId = ownerCtx.activeMess.id;
    const supabase = createClient();

    const channelName = `realtime-kitchen-${activeMessId}-${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "meal_entries",
          filter: `mess_id=eq.${activeMessId}`,
        },
        (payload: any) => {
          if (payload.eventType === "UPDATE" && payload.new) {
            const updated = payload.new as any;
            setMeals((prev) =>
              prev.map((m) => {
                if (m.id !== updated.id) return m;
                const specialChoice = (updated.special_choice as "paneer" | "chicken") ||
                  (updated.override_note?.toLowerCase().includes("chicken") ? "chicken" :
                   updated.override_note?.toLowerCase().includes("paneer") ? "paneer" : null);
                const isSpecial = Boolean(
                  specialChoice ||
                  updated.is_special_opt_in ||
                  (updated.price_paise_snapshot && updated.price_paise_snapshot > 8000) ||
                  (updated.override_note && updated.override_note.toLowerCase().includes("special"))
                );
                return {
                  ...m,
                  status: updated.status || m.status,
                  specialChoice: specialChoice ?? m.specialChoice,
                  isSpecial,
                  isSpecialOptIn: isSpecial,
                  pricePaise: updated.price_paise_snapshot || m.pricePaise,
                  overrideNote: updated.override_note !== undefined ? updated.override_note : m.overrideNote,
                };
              })
            );
            // Re-fetch to guarantee joined names, totals, and counts stay completely fresh
            fetchAttendance(selectedDate, selectedSlot, activeMessId);
          } else if (payload.eventType === "INSERT" || payload.eventType === "DELETE") {
            fetchAttendance(selectedDate, selectedSlot, activeMessId);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "memberships",
          filter: `mess_id=eq.${activeMessId}`,
        },
        () => {
          // Re-fetch when a new member joins or is approved
          fetchAttendance(selectedDate, selectedSlot, activeMessId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [ownerCtx?.activeMess.id, selectedDate, selectedSlot, fetchAttendance]);

  const cutoffTime24h = selectedSlot === "Morning" ? "06:00" : selectedSlot === "Lunch" ? "10:30" : "17:30";
  const cutoffStatus = getMealCutoffStatus(
    cutoffTime24h,
    undefined,
    selectedDate
  );

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "eating" | "skipped" | "pending">("all");

  // Attendance Records state
  const [meals, setMeals] = useState<KitchenMealRecord[]>([]);

  // Bulk Action Undo state
  const [undoToastVisible, setUndoToastVisible] = useState(false);
  const [previousMealsState, setPreviousMealsState] = useState<KitchenMealRecord[] | null>(null);
  const [undoCountdown, setUndoCountdown] = useState(5);

  // Modals state
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);
  const [isCookSlipModalOpen, setIsCookSlipModalOpen] = useState(false);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [selectedMemberForOverride, setSelectedMemberForOverride] = useState<KitchenMealRecord | null>(null);

  // 1-Tap Toggle: Mark Eaten (Persisted to Supabase)
  const handleToggleEaten = async (id: string) => {
    let nextStatus: "expected" | "eaten" = "eaten";
    setMeals((prev) =>
      prev.map((m) => {
        if (m.id === id) {
          nextStatus = m.status === "eaten" ? "expected" : "eaten";
          return { ...m, status: nextStatus };
        }
        return m;
      })
    );
    await updateMealStatusAction({ mealId: id, newStatus: nextStatus });
  };

  // 1-Tap Mark No-Show (Persisted to Supabase)
  const handleMarkNoShow = async (id: string) => {
    setMeals((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: "no_show" } : m))
    );
    await updateMealStatusAction({ mealId: id, newStatus: "no_show" });
  };

  // Bulk Action: Mark All Expected as Eaten (Persisted to Supabase)
  const handleBulkMarkEaten = async () => {
    const expectedIds = meals.filter((m) => m.status === "expected").map((m) => m.id);
    setPreviousMealsState([...meals]);
    setMeals((prev) =>
      prev.map((m) => (m.status === "expected" ? { ...m, status: "eaten" } : m))
    );
    setUndoToastVisible(true);
    setUndoCountdown(5);

    const timer = setInterval(() => {
      setUndoCountdown((c) => {
        if (c <= 1) {
          clearInterval(timer);
          setUndoToastVisible(false);
          return 0;
        }
        return c - 1;
      });
    }, 1000);

    if (expectedIds.length > 0) {
      await bulkUpdateMealStatusAction({ mealIds: expectedIds, newStatus: "eaten" });
    }
  };

  const handleUndoBulkAction = async () => {
    if (previousMealsState) {
      const revertIds = previousMealsState.filter((m) => m.status === "expected").map((m) => m.id);
      setMeals(previousMealsState);
      setPreviousMealsState(null);
      setUndoToastVisible(false);

      if (revertIds.length > 0) {
        await bulkUpdateMealStatusAction({ mealIds: revertIds, newStatus: "expected" });
      }
    }
  };

  // Add Walk-in Guest
  const handleAddWalkIn = async (guest: {
    name: string;
    portion: "HALF" | "FULL" | "CUSTOM";
    pricePaise: number;
    paymentMode: "cash" | "upi";
  }) => {
    const newGuest: KitchenMealRecord = {
      id: `walkin-${Date.now()}`,
      name: guest.name,
      phone: "Walk-in Guest",
      portion: guest.portion,
      isSpecial: false,
      status: "eaten",
      pricePaise: guest.pricePaise,
      isWalkIn: true,
      overrideNote: `Walk-in Guest (${guest.name}, ${guest.portion} Diet, Paid via ${guest.paymentMode.toUpperCase()})`,
    };
    setMeals((prev) => [newGuest, ...prev]);

    // Persist to Supabase
    const todayIST = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
    await recordWalkInMealAction({
      messId: ownerCtx?.activeMess.id,
      date: todayIST,
      slotName: selectedSlot,
      guestName: guest.name,
      portion: guest.portion === "HALF" ? "HALF" : "FULL",
      pricePaise: guest.pricePaise,
      paymentMode: guest.paymentMode,
    });
  };

  // Post-Cutoff Override Handler (With Mandatory DB Audit Note)
  const handleSaveOverride = async (params: {
    mealId: string;
    newStatus: "expected" | "eaten" | "skipped" | "no_show";
    overrideNote: string;
  }) => {
    setMeals((prev) =>
      prev.map((m) =>
        m.id === params.mealId
          ? {
              ...m,
              status: params.newStatus,
              overrideNote: params.overrideNote,
            }
          : m
      )
    );

    // Persist override to Supabase audit record
    await recordKitchenOverrideAction({
      mealId: params.mealId,
      newStatus: params.newStatus,
      overrideNote: params.overrideNote,
    });
  };

  // Calculated Headcount KPIs
  const kpis: KitchenHeadcountKPIs = useMemo(() => {
    return calculateKitchenKPIs(meals);
  }, [meals]);

  // Filtered members list
  const filteredMeals = meals.filter((m) => {
    const matchesFilter =
      activeFilter === "all"
        ? true
        : activeFilter === "eating"
        ? m.status === "expected" || m.status === "eaten"
        : activeFilter === "pending"
        ? m.status === "expected"
        : m.status === "skipped";

    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !query ||
      m.name.toLowerCase().includes(query) ||
      (m.phone ? m.phone.includes(query) : false);

    return matchesFilter && matchesQuery;
  });

  return (
    <AppShell
      role="owner"
      activeTab="kitchen"
      messName={ownerCtx?.activeMess.name}
      messCode={ownerCtx?.activeMess.joinCode}
      userName={ownerCtx?.profile.fullName}
    >
      <div className="space-y-4 max-w-lg mx-auto w-full pb-24">
        {/* Semantic H1 for screen readers and SEO */}
        <h1 className="sr-only">Kitchen Live Headcount &amp; Cook Slip</h1>

        {/* ======================================================= */}
        {/* 1. STICKY DATE & SLOT CONTROLS BAR                      */}
        {/* ======================================================= */}
        <div className="sticky top-14 md:top-0 z-30 bg-white/95 backdrop-blur-md -mx-3 sm:-mx-6 px-3 sm:px-6 py-2.5 border-b border-[#E4E7EC] shadow-xs">
          <div className="flex items-center justify-between gap-2">
            {/* Date Switcher */}
            <div className="flex items-center gap-1 bg-[#F2F4F7] p-1 rounded-lg border border-[#E4E7EC]">
              <button
                type="button"
                onClick={() => setSelectedDate((prev) => addDaysIST(prev, -1))}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 hover:bg-white rounded text-[#667085] hover:text-[#101828] transition-colors"
                title="Previous Day"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-[#101828] px-2 select-none">
                {(() => {
                  const today = getTodayIST();
                  const yesterday = addDaysIST(today, -1);
                  const tomorrow = addDaysIST(today, 1);
                  const parts = formatDatePartsIST(selectedDate);
                  if (selectedDate === today) {
                    return `${language === "hi" ? "आज" : language === "mr" ? "आज" : "Today"}, ${parts.dayNum} ${parts.monthShort}`;
                  }
                  if (selectedDate === yesterday) {
                    return `${language === "hi" ? "कल" : language === "mr" ? "काल" : "Yesterday"}, ${parts.dayNum} ${parts.monthShort}`;
                  }
                  if (selectedDate === tomorrow) {
                    return `${language === "hi" ? "कल" : language === "mr" ? "उद्या" : "Tomorrow"}, ${parts.dayNum} ${parts.monthShort}`;
                  }
                  return `${parts.dayShort}, ${parts.dayNum} ${parts.monthShort}`;
                })()}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDate((prev) => addDaysIST(prev, 1))}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 hover:bg-white rounded text-[#667085] hover:text-[#101828] transition-colors"
                title="Next Day"
                aria-label="Next day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Action Buttons: Declare Holiday & Share Cook Slip */}
            <div className="flex items-center gap-1.5">
              <Link href="/owner/holidays">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<CalendarOff className="w-3.5 h-3.5 text-[#B45309]" />}
                  className="text-xs font-bold border-[#FDE68A] text-[#B45309] hover:bg-[#FEF3C7] min-h-[44px] px-2.5 sm:px-3 select-none"
                  title={t("declareHoliday")}
                >
                  <span className="hidden xs:inline">{t("declareHoliday")}</span>
                  <span className="xs:hidden">Holiday</span>
                </Button>
              </Link>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsCookSlipModalOpen(true)}
                leftIcon={<Share2 className="w-3.5 h-3.5 text-[#0F5132]" />}
                className="text-xs font-bold border-[#A7F3D0] text-[#0F5132] hover:bg-[#ECFDF3] min-h-[44px] px-2.5 sm:px-3 select-none"
              >
                {t("cookSlip")}
              </Button>
            </div>
          </div>

          {/* Dynamic Slot Tabs (Morning | Lunch | Dinner or custom) */}
          {(() => {
            const displaySlots =
              activeSlots.length > 0
                ? activeSlots.map((s) => s.name)
                : ["Morning", "Lunch", "Dinner"];
            const colClass =
              displaySlots.length === 1
                ? "grid-cols-1"
                : displaySlots.length === 2
                ? "grid-cols-2"
                : "grid-cols-3";

            return (
              <div className={cn("grid gap-1 p-1 bg-[#EAECF0] rounded-lg mt-2 border border-[#D0D5DD]/70 text-xs font-bold", colClass)}>
                {displaySlots.map((slotName) => {
                  const isSelected = selectedSlot.toLowerCase() === slotName.toLowerCase();
                  return (
                    <button
                      key={slotName}
                      type="button"
                      onClick={() => setSelectedSlot(slotName)}
                      className={cn(
                        "py-1.5 rounded-md transition-all text-center touch-target select-none",
                        isSelected
                          ? "bg-white text-[#0F5132] shadow-xs"
                          : "text-[#475467] hover:text-[#101828]"
                      )}
                    >
                      {getSlotLabel(slotName)}
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>

        {/* Cutoff Status Indicator */}
        <div className="flex items-center justify-between" suppressHydrationWarning>
          <Badge
            variant={cutoffStatus.isPassed ? "amber" : "emerald"}
            size="md"
            dot
            className="font-numeric"
            suppressHydrationWarning
          >
            {cutoffStatus.isPassed
              ? (language === "hi" ? "अंतिम गिनती • समय समाप्त" : language === "mr" ? "अंतिम मोजणी • वेळ संपली" : "Final Count • Cutoff Passed")
              : `${cutoffStatus.formattedRemaining} • ${t("liveHeadcount")}`}
          </Badge>

          <span className="text-xs text-[#667085] font-numeric" suppressHydrationWarning>
            {t("skipCutoffLabel")}: {cutoffStatus.formattedCutoffTime}
          </span>
        </div>

        {/* Owner Onboarding Setup Checklist Card */}
        <OwnerSetupChecklist />

        {/* ======================================================= */}
        {/* 2. 2X2 HIGH-CONTRAST HEADCOUNT KPI GRID                 */}
        {/* Bold tabular numerals for instant kitchen visibility    */}
        {/* ======================================================= */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* KPI 1: TOTAL PLATES TO COOK */}
          <div className="p-4 rounded-xl bg-[#0F5132] text-white shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A7F3D0]">
              {t("todayCountLabel")}
            </span>
            <div className="text-3xl sm:text-4xl font-black font-numeric tabular-nums mt-1 tracking-tight">
              {kpis.totalPlatesToCook}
            </div>
            <span className="text-[10px] text-white/80 font-numeric mt-1">
              {kpis.eatenPlates} {t("markedEaten")}
            </span>
          </div>

          {/* KPI 2: FULL PLATES */}
          <div className="p-4 rounded-xl bg-white border border-[#E4E7EC] shadow-xs flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#475467]">
              {t("fullDiet")}
            </span>
            <div className="text-3xl sm:text-4xl font-black font-numeric tabular-nums text-[#101828] mt-1 tracking-tight">
              {kpis.fullPlates}
            </div>
            <span className="text-[10px] text-[#0F5132] font-bold font-numeric mt-1">
              3 Rotis + Full Bowl
            </span>
          </div>

          {/* KPI 3: HALF PLATES */}
          <div className="p-4 rounded-xl bg-white border border-[#E4E7EC] shadow-xs flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#475467]">
              {t("halfDiet")}
            </span>
            <div className="text-3xl sm:text-4xl font-black font-numeric tabular-nums text-[#101828] mt-1 tracking-tight">
              {kpis.halfPlates}
            </div>
            <span className="text-[10px] text-[#475467] font-medium font-numeric mt-1">
              2 Rotis + Medium Bowl
            </span>
          </div>

          {/* KPI 4: SPECIALS / CUSTOM / SKIPPED */}
          <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] shadow-xs flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              {(kpis.paneerPlates > 0 || kpis.chickenPlates > 0)
                ? (language === "hi"
                    ? "पनीर व चिकन विशेष थालियां"
                    : language === "mr"
                    ? "पनीर व चिकन विशेष ताटे"
                    : "Paneer & Chicken Specials")
                : kpis.customPlates > 0
                ? "Custom & Specials"
                : specialMenuInfo.isSpecial
                ? (language === "hi"
                    ? `विशेष थाली (₹${specialMenuInfo.specialPriceRupees || 120})`
                    : language === "mr"
                    ? `विशेष ताट (₹${specialMenuInfo.specialPriceRupees || 120})`
                    : `Special Plates (₹${specialMenuInfo.specialPriceRupees || 120})`)
                : "Specials / Skips"}
            </span>
            <div className="text-2xl sm:text-3xl font-black font-numeric tabular-nums text-[#B45309] mt-1 tracking-tight">
              {(kpis.paneerPlates > 0 || kpis.chickenPlates > 0) ? (
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-emerald-800 text-lg sm:text-2xl">
                    {kpis.paneerPlates} <span className="text-xs font-bold">{language === "hi" ? "पनीर" : language === "mr" ? "पनीर" : "Paneer"}</span>
                  </span>
                  <span className="text-amber-700 font-bold">•</span>
                  <span className="text-amber-900 text-lg sm:text-2xl">
                    {kpis.chickenPlates} <span className="text-xs font-bold">{language === "hi" ? "चिकन" : language === "mr" ? "चिकन" : "Chicken"}</span>
                  </span>
                </div>
              ) : kpis.customPlates > 0 ? (
                `${kpis.customPlates} Custom`
              ) : (
                `${kpis.specialOptIns} Special`
              )}
            </div>
            <div className="text-[10px] text-[#B45309] font-bold font-numeric mt-1 flex flex-wrap items-center gap-1">
              {kpis.customPlates > 0 &&
                Object.entries(kpis.customBreakdown).map(([name, count]) => (
                  <span key={name} className="bg-white/80 px-1 py-0.5 rounded text-[9px]">
                    {name}: {count}
                  </span>
                ))}
              <span>{kpis.skippedPlates} Skipped (₹0)</span>
            </div>
          </div>
        </div>

        {/* 5-Second Undo Bulk Action Banner */}
        {undoToastVisible && (
          <div className="p-3 bg-[#101828] text-white rounded-xl flex items-center justify-between text-xs shadow-lg animate-in slide-in-from-top">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#A7F3D0]" />
              <span>Marked all expected as eaten ({undoCountdown}s)</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleUndoBulkAction}
              className="h-7 px-2.5 text-xs font-bold text-[#101828] bg-white hover:bg-[#F2F4F7]"
              leftIcon={<RotateCcw className="w-3 h-3" />}
            >
              Undo
            </Button>
          </div>
        )}

        {/* ======================================================= */}
        {/* 3. SEARCH & FILTER PILLS                                */}
        {/* ======================================================= */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <Input
                placeholder={t("searchMemberPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-[#667085]" />}
              />
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={() => setIsWalkInModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
              className="shrink-0 whitespace-nowrap"
            >
              {t("walkInGuest")}
            </Button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs font-bold">
            {(
              [
                { id: "all", label: t("allMembers") },
                { id: "pending", label: t("pendingMark") },
                { id: "eating", label: t("allEating") },
                { id: "skipped", label: t("skippedLabel") },
              ] as const
            ).map((filter) => {
              const isSelected = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setActiveFilter(filter.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg border whitespace-nowrap transition-colors touch-target",
                    isSelected
                      ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                      : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F9FAFB]"
                  )}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ======================================================= */}
        {/* 4. LIVE MEMBER ROWS (48px Touch Targets)                */}
        {/* Fast one-handed operation                               */}
        {/* ======================================================= */}
        <div className="space-y-2.5">
          {filteredMeals.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[#667085]">
              {searchQuery.trim() ? `No members found matching "${searchQuery}".` : "No members scheduled for this slot."}
            </Card>
          ) : (
            filteredMeals.map((member) => {
              const isEaten = member.status === "eaten";
              const isSkipped = member.status === "skipped";
              const isNoShow = member.status === "no_show";

              return (
                <div
                  key={member.id}
                  className={cn(
                    "p-3 sm:p-3.5 rounded-xl border bg-white flex items-center justify-between gap-2.5 transition-all shadow-xs min-h-[58px]",
                    isEaten
                      ? "border-[#A7F3D0] bg-[#ECFDF3]/20"
                      : isSkipped
                      ? "border-[#FECDCA] bg-[#FEF3F2]/30 opacity-75"
                      : isNoShow
                      ? "border-[#FECDCA] bg-[#FEF3F2]/60"
                      : "border-[#E4E7EC]"
                  )}
                >
                  {/* Left: Name, Portion & Notes */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm text-[#101828] truncate">
                        {member.name}
                      </span>
                      {member.isWalkIn && (
                        <span className="text-[10px] font-bold bg-[#FEF3C7] text-[#B45309] px-1.5 rounded">
                          {t("walkInGuest")}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-0.5 text-xs">
                      {/* Portion Pill */}
                      <span
                        className={cn(
                          "px-2 py-0.2 rounded font-bold font-numeric text-[11px]",
                          member.portion === "CUSTOM"
                            ? "bg-[#ECFDF3] text-[#0F5132] border border-[#A7F3D0]"
                            : member.portion === "FULL"
                            ? "bg-[#F2F4F7] text-[#101828]"
                            : "bg-[#FEF3C7] text-[#B45309]"
                        )}
                      >
                        {member.portion === "CUSTOM"
                          ? member.customPortionName || "Custom Thali"
                          : member.portion === "FULL"
                          ? t("fullDiet")
                          : t("halfDiet")}
                      </span>

                      {member.specialChoice === "chicken" ? (
                        <span className="text-[10px] font-bold text-amber-900 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded">
                          {language === "hi" ? "चिकन विशेष" : language === "mr" ? "चिकन विशेष" : "Chicken Special"}
                        </span>
                      ) : member.specialChoice === "paneer" ? (
                        <span className="text-[10px] font-bold text-emerald-900 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded">
                          {language === "hi" ? "पनीर विशेष" : language === "mr" ? "पनीर विशेष" : "Paneer Special"}
                        </span>
                      ) : member.isSpecial ? (
                        <span className="text-[10px] font-bold text-[#B45309] bg-[#FEF3C7] px-1.5 rounded">
                          +Special Feast
                        </span>
                      ) : null}

                      <span className="font-numeric text-[#667085] text-[11px]">
                        {formatPaise(member.pricePaise)}
                      </span>
                    </div>

                    {member.overrideNote && (
                      <p className="text-[10px] text-[#667085] italic truncate mt-0.5">
                        {member.overrideNote}
                      </p>
                    )}
                  </div>

                  {/* Right: Fast 48px Touch Toggle Controls */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Post-Cutoff Override Trigger */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMemberForOverride(member);
                        setIsOverrideModalOpen(true);
                      }}
                      className="p-2 text-[#667085] hover:text-[#0F5132] hover:bg-[#F2F4F7] rounded-lg transition-colors touch-target"
                      title="Adjust status with override note"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    {/* 1-Tap Toggle Eaten */}
                    {isSkipped ? (
                      <button
                        type="button"
                        onClick={() => handleToggleEaten(member.id)}
                        className="h-10 px-3 rounded-lg border border-[#FDE68A] bg-[#FEF3C7] text-[#B45309] text-xs font-bold flex items-center gap-1 hover:bg-[#FDE68A] transition-colors touch-target"
                      >
                        <span>{t("skippedLabel")}</span>
                      </button>
                    ) : isEaten ? (
                      <button
                        type="button"
                        onClick={() => handleToggleEaten(member.id)}
                        className="h-10 px-3 rounded-lg bg-[#0F5132] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs touch-target select-none"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#A7F3D0]" />
                        <span>{t("eatenLabel")}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleEaten(member.id)}
                        className="h-10 px-3 rounded-lg border border-[#0F5132] text-[#0F5132] hover:bg-[#ECFDF3] text-xs font-bold flex items-center gap-1 touch-target select-none"
                      >
                        <span>{t("markEaten")}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ======================================================= */}
        {/* 5. STICKY BULK ACTION BAR                               */}
        {/* ======================================================= */}
        <div className="pt-2">
          <Button
            variant="secondary"
            size="lg"
            onClick={handleBulkMarkEaten}
            className="w-full h-12 text-sm font-bold border-[#0F5132] text-[#0F5132] hover:bg-[#ECFDF3]"
            leftIcon={<CheckCircle2 className="w-4 h-4 text-[#0F5132]" />}
          >
            {t("markAllExpectedEaten")}
          </Button>
        </div>

        {/* ======================================================= */}
        {/* 6. BOTTOM DAILY REVENUE STRIP                           */}
        {/* Realtime Live Pulse Indicator                           */}
        {/* ======================================================= */}
        <Card className="p-4 bg-white border-[#E4E7EC] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#667085] font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0F5132] animate-pulse" />
              <span>{t("realtimeKitchenSync")}</span>
            </span>
            <span className="text-[11px] text-[#0F5132] font-semibold">
              {t("updatedJustNow")}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-[#F2F4F7] text-xs font-numeric">
            <div>
              <span className="text-[#667085] block text-[11px]">{t("markedEatenRevenue")}</span>
              <span className="text-base font-black text-[#0F5132]">
                {formatPaise(kpis.markedEatenRevenuePaise)}
              </span>
            </div>

            <div className="text-right">
              <span className="text-[#667085] block text-[11px]">{t("totalExpectedRevenue")}</span>
              <span className="text-base font-black text-[#101828]">
                {formatPaise(kpis.totalExpectedRevenuePaise)}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Modals */}
      <CookSlipModal
        isOpen={isCookSlipModalOpen}
        onClose={() => setIsCookSlipModalOpen(false)}
        messName={ownerCtx?.activeMess.name || "My Mess"}
        dateStr={selectedDate}
        slotName={selectedSlot}
        servingTime={selectedSlot === "Morning" ? "7:30 AM – 9:30 AM" : selectedSlot === "Dinner" ? "7:30 PM – 9:30 PM" : "12:30 PM – 2:30 PM"}
        cutoffTime={cutoffStatus.formattedCutoffTime}
        kpis={kpis}
        menuSummary={menuSummary}
        isCutoffPassed={cutoffStatus.isPassed}
        specialPriceRupees={specialMenuInfo.specialPriceRupees}
      />

      <WalkInModal
        isOpen={isWalkInModalOpen}
        onClose={() => setIsWalkInModalOpen(false)}
        onAddWalkIn={handleAddWalkIn}
        defaultFullPricePaise={8000}
        defaultHalfPricePaise={6000}
      />

      <OverrideModal
        isOpen={isOverrideModalOpen}
        onClose={() => setIsOverrideModalOpen(false)}
        meal={selectedMemberForOverride}
        onSaveOverride={handleSaveOverride}
      />
    </AppShell>
  );
}

export default function KitchenDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#667085]">Loading kitchen dashboard...</div>}>
      <KitchenDashboardContent />
    </Suspense>
  );
}
