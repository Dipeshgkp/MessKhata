"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  CheckCircle2,
  XCircle,
  CalendarDays,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  PauseCircle,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  UtensilsCrossed,
  RotateCcw,
  ReceiptText,
  Check,
  Copy,
  QrCode,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Input } from "@/components/ui/Input";
import { formatPaise } from "@/lib/domain/currency";
import { formatTime12h } from "@/lib/utils/timeFormat";
import { getMealCutoffStatus } from "@/lib/domain/cutoff";
import {
  getMonthDateRange,
  getTodayIST,
  getWeekdayNameIST,
  addDaysToDateStr,
} from "@/lib/domain/date";
import { calculateKhataBalance, LedgerItem } from "@/lib/domain/billing";
import {
  toggleMealSkipAction,
  changeMealPortionAction,
  ensureMealEntriesForStudentAction,
} from "@/app/actions/mealActions";
import {
  optInSpecialMealAction,
  applyCustomerPauseAction,
  updateSpecialDishChoiceAction,
  reportPaymentClaimAction,
} from "@/app/actions/customerActions";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { enqueueOfflineSkip, syncPendingSkips } from "@/lib/offline/skipQueue";
import { resolveCustomerMembership } from "@/lib/domain/authGuards";
import { cn } from "@/lib/utils";

// 7-day pill generator around today
const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function computeSlotCutoffTime24h(slot?: {
  cutoff_time?: string | null;
  cutoff_hours?: number | null;
  start_time?: string | null;
  name?: string | null;
}): string {
  if (slot?.cutoff_time) {
    return slot.cutoff_time.substring(0, 5);
  }
  const startTime = slot?.start_time ? slot.start_time.substring(0, 5) : "";
  const cutoffHours = typeof slot?.cutoff_hours === "number" ? slot.cutoff_hours : 2;
  if (startTime) {
    const [h, m] = startTime.split(":").map(Number);
    let cutoffH = (h || 0) - cutoffHours;
    if (cutoffH < 0) cutoffH += 24;
    return `${cutoffH.toString().padStart(2, "0")}:${(m || 0).toString().padStart(2, "0")}`;
  }
  const name = slot?.name?.toLowerCase() || "";
  if (name.includes("dinner") || name.includes("night")) return "17:30";
  if (name.includes("morning") || name.includes("breakfast")) return "07:00";
  return "10:30";
}

function generateCustomerDateStrip() {
  const todayIST = getTodayIST();
  const list = [];
  // Start from yesterday (-1) to +5 days
  for (let i = -1; i <= 5; i++) {
    const dateStr = addDaysToDateStr(todayIST, i);
    const dayName = getWeekdayNameIST(dateStr, "short");
    const dayNum = parseInt(dateStr.split("-")[2], 10);
    list.push({
      dateStr,
      dayName,
      dayNum,
      isToday: i === 0,
      isYesterday: i === -1,
      isTomorrow: i === 1,
      dotColor: i < 0 ? "bg-[#98A2B3]" : i === 0 ? "bg-[#0F5132]" : "bg-[#A7F3D0]",
    });
  }
  return list;
}

function CustomerTodayContent() {
  const router = useRouter();
  const { language, t } = useLanguage();

  const getSkipLabel = (slotName: string) => {
    const lower = slotName.toLowerCase();
    if (lower.includes("morning")) return t("skipMorning");
    if (lower.includes("lunch")) return t("skipLunch");
    if (lower.includes("dinner")) return t("skipDinner");
    return `${t("skipLunch").split(" ")[0]} ${slotName}`;
  };

  const getUndoSkipLabel = (slotName: string) => {
    const lower = slotName.toLowerCase();
    if (lower.includes("morning")) return t("undoMorningSkip");
    if (lower.includes("lunch")) return t("undoLunchSkip");
    if (lower.includes("dinner")) return t("undoDinnerSkip");
    return `${t("undoLunchSkip").split(" ")[0]} ${slotName}`;
  };
  const [isMounted, setIsMounted] = useState(false);
  const [monthDuePaise, setMonthDuePaise] = useState(0);
  const [mealsEatenCount, setMealsEatenCount] = useState(0);
  const [skipsSavedCount, setSkipsSavedCount] = useState(0);
  const [isMonthlyPlan, setIsMonthlyPlan] = useState(false);
  const [defaultSpecialChoice, setDefaultSpecialChoice] = useState<"paneer" | "chicken" | null>(null);
  const [activeMembershipId, setActiveMembershipId] = useState<string>("");
  const [activeMessId, setActiveMessId] = useState<string>("");
  const [activeMessName, setActiveMessName] = useState<string>("");
  const [activeMessCode, setActiveMessCode] = useState<string>("");
  const [activeUserName, setActiveUserName] = useState<string>("");

  // Monthly Bill Due & Payment Sheet state
  const [billBreakdown, setBillBreakdown] = useState<{
    regularPaise: number;
    specialPaise: number;
    skipsPaise: number;
    paidPaise: number;
    totalDuePaise: number;
    upiId: string;
    upiQrUrl?: string;
  } | null>(null);
  const [isNotifyPaidOpen, setIsNotifyPaidOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [notifyAmount, setNotifyAmount] = useState("");
  const [notifyMethod, setNotifyMethod] = useState<"upi" | "cash">("upi");
  const [notifyRef, setNotifyRef] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    setIsMounted(true);

    // Online event handler for syncing offline skip queue
    const handleOnline = () => {
      syncPendingSkips(toggleMealSkipAction).then(({ syncedCount }) => {
        if (syncedCount > 0) {
          setFeedbackNotice(`Reconnected! Synced ${syncedCount} offline meal skip${syncedCount > 1 ? "s" : ""}.`);
        }
      });
    };
    window.addEventListener("online", handleOnline);

    // Fetch dynamic logged-in customer membership
    const supabase = createClient();
    async function loadCustomerData() {
      try {
        const authCtx = await resolveCustomerMembership(supabase, router);
        if (!authCtx) return;

        const targetMemId = authCtx.activeMembership.id;
        const targetMessId = authCtx.activeMembership.messId;
        setActiveMembershipId(targetMemId);
        setActiveMessId(targetMessId);
        setActiveMessName(authCtx.activeMembership.messName);
        setActiveMessCode(authCtx.activeMembership.messCode);
        setActiveUserName(authCtx.profile.fullName);

        // Fetch membership plan type to distinguish Monthly Plan vs Pay-Per-Meal
        const { data: memberRecord }: any = await supabase
          .from("memberships")
          .select("id, plan_id, default_special_choice, plans(type)")
          .eq("id", targetMemId)
          .maybeSingle();

        if (memberRecord?.default_special_choice) {
          setDefaultSpecialChoice(memberRecord.default_special_choice);
        }

        if (memberRecord?.plans?.type === "monthly") {
          setIsMonthlyPlan(true);
        } else {
          setIsMonthlyPlan(false);
        }

        const { startOfMonth, endOfMonth } = getMonthDateRange();

        // Live eaten count
        const { data: eaten } = await supabase
          .from("meal_entries")
          .select("id")
          .eq("membership_id", targetMemId)
          .gte("date", startOfMonth)
          .lte("date", endOfMonth)
          .eq("status", "eaten");

        if (eaten) {
          setMealsEatenCount(eaten.length);
        }

        // Live skips count
        const { data: skips } = await supabase
          .from("meal_entries")
          .select("id")
          .eq("membership_id", targetMemId)
          .gte("date", startOfMonth)
          .lte("date", endOfMonth)
          .eq("status", "skipped");

        if (skips) {
          setSkipsSavedCount(skips.length);
        }

        // Fetch Mess UPI Details
        const { data: messData } = await supabase
          .from("messes")
          .select("name, upi_id, upi_qr_url")
          .eq("id", targetMessId)
          .maybeSingle();

        // Live khata dues - strictly matches /customer/passbook
        const { data: ledger } = await supabase
          .from("ledger_entries")
          .select("*")
          .eq("membership_id", targetMemId);

        if (ledger && ledger.length > 0) {
          const ledgerItems: LedgerItem[] = (ledger as any[]).map((tx) => ({
            id: tx.id,
            membershipId: tx.membership_id,
            type: tx.type,
            amountPaise: tx.amount_paise,
            date: tx.date,
            note: tx.note || "",
            method: tx.method,
            createdAt: tx.created_at,
          }));
          const khata = calculateKhataBalance(ledgerItems);
          const due = Math.max(0, khata.balancePaise);
          setMonthDuePaise(due);

          let regularPaise = 0;
          let specialPaise = 0;
          let skipsPaise = 0;
          let paidPaise = 0;

          for (const tx of ledgerItems) {
            if (tx.type === "charge") {
              const note = (tx.note || "").toLowerCase();
              if (note.includes("special") || note.includes("chicken") || note.includes("paneer")) {
                specialPaise += tx.amountPaise;
              } else {
                regularPaise += tx.amountPaise;
              }
            } else if (tx.type === "credit") {
              skipsPaise += tx.amountPaise;
            } else if (tx.type === "payment") {
              paidPaise += tx.amountPaise;
            }
          }

          if (due > 0) {
            setBillBreakdown({
              regularPaise,
              specialPaise,
              skipsPaise,
              paidPaise,
              totalDuePaise: due,
              upiId: (messData as any)?.upi_id || "",
              upiQrUrl: (messData as any)?.upi_qr_url || undefined,
            });
          } else {
            setBillBreakdown(null);
          }
        } else {
          setMonthDuePaise(0);
          setBillBreakdown(null);
        }
      } catch (err) {
        console.warn("Failed to load customer today initial data:", err);
      }
    }

    loadCustomerData();

    return () => {
      window.removeEventListener("online", handleOnline);
    };
  }, []);
  const dateStrip = generateCustomerDateStrip();
  const [selectedDate, setSelectedDate] = useState(dateStrip[1].dateStr); // default Today
  const [feedbackNotice, setFeedbackNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Live query to fetch live meal entries, slots, and published menus for the selected day
  useEffect(() => {
    if (!activeMembershipId) return;
    const supabase = createClient();
    async function loadDayData() {
      try {
        // 1. Fetch active slots for this mess
        let slotsQuery = supabase
          .from("meal_slots")
          .select("id, name, start_time, end_time, cutoff_type, cutoff_time, cutoff_hours, sort_order, is_active")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });
        if (activeMessId) {
          slotsQuery = slotsQuery.eq("mess_id", activeMessId);
        }
        const { data: slotsData } = await slotsQuery;
        const messSlots = slotsData || [];

        // 2. Fetch custom portions for this mess
        let portionQuery = supabase
          .from("portion_types")
          .select("id, name, price_paise, slot_id, is_custom, is_default")
          .eq("is_custom", true);
        if (activeMessId) {
          portionQuery = portionQuery.eq("mess_id", activeMessId);
        }
        const { data: customPortions } = await portionQuery;

        // 3. Fetch day menus for this mess and date
        let menuQuery = supabase
          .from("menus")
          .select("slot_id, enabled_custom_portion_ids, items, is_special, special_label, special_price, special_price_paise, apply_special_surcharge_to_monthly, has_paneer_special, paneer_price, has_chicken_special, chicken_price, meal_slots:slot_id(name)")
          .eq("date", selectedDate);
        if (activeMessId) {
          menuQuery = menuQuery.eq("mess_id", activeMessId);
        }
        const { data: dayMenus } = await menuQuery;

        // 4. Fetch live meal entries for active member
        let currentRealEntries: any[] = (await supabase
          .from("meal_entries")
          .select(`
            id,
            status,
            date,
            slot_id,
            portion_type_id,
            is_special_opt_in,
            special_choice,
            override_note,
            price_paise_snapshot,
            meal_slots:slot_id (
              id,
              name,
              start_time,
              end_time,
              cutoff_type,
              cutoff_time,
              cutoff_hours
            ),
            portion_types:portion_type_id (
              id,
              name,
              price_paise,
              is_custom
            )
          `)
          .eq("membership_id", activeMembershipId)
          .eq("date", selectedDate)).data || [];

        // Check if any active mess slot is missing an explicit meal_entries row in DB
        const missingSlot = messSlots.some(
          (slot: any) => !currentRealEntries.some((e: any) => e.slot_id === slot.id)
        );

        if (missingSlot && activeMessId) {
          await ensureMealEntriesForStudentAction({
            messId: activeMessId,
            membershipId: activeMembershipId,
            dateStr: selectedDate,
          });

          // Re-fetch to ensure genuine database UUIDs are bound to state
          const { data: refreshed } = await supabase
            .from("meal_entries")
            .select(`
              id,
              status,
              date,
              slot_id,
              portion_type_id,
              is_special_opt_in,
              special_choice,
              override_note,
              price_paise_snapshot,
              meal_slots:slot_id (
                id,
                name,
                start_time,
                end_time,
                cutoff_type,
                cutoff_time,
                cutoff_hours
              ),
              portion_types:portion_type_id (
                id,
                name,
                price_paise,
                is_custom
              )
            `)
            .eq("membership_id", activeMembershipId)
            .eq("date", selectedDate);
          if (refreshed && refreshed.length > 0) {
            currentRealEntries = refreshed;
          }
        }

        // Build unified meals list
        if (messSlots && (messSlots as any[]).length > 0) {
          const mapped = (messSlots as any[]).map((slot: any) => {
            const slotName = slot.name || "Meal";
            const matchingEntry = currentRealEntries.find(
              (e: any) => e.slot_id === slot.id || e.meal_slots?.name?.toLowerCase() === slotName.toLowerCase()
            );
            const menu = (dayMenus as any[])?.find(
              (dm) =>
                dm.slot_id === slot.id ||
                dm.meal_slots?.name?.toLowerCase() === slotName.toLowerCase()
            );

            const enabledIds: string[] = menu?.enabled_custom_portion_ids || [];
            const available = ((customPortions as any[]) || [])
              .filter((cp) => cp.slot_id === slot.id && (enabledIds.length === 0 || enabledIds.includes(cp.id)))
              .map((cp) => ({
                id: cp.id,
                name: cp.name,
                pricePaise: cp.price_paise,
              }));

            const startTime = slot.start_time ? slot.start_time.substring(0, 5) : "12:30";
            const endTime = slot.end_time ? slot.end_time.substring(0, 5) : "14:30";
            const isPreviousDay = slot.cutoff_type === "previous_day_time";
            const cutoff = slot.cutoff_time ? slot.cutoff_time.substring(0, 5) : computeSlotCutoffTime24h(slot);

            const entryStatus = matchingEntry?.status || "expected";
            const entryPortion = matchingEntry?.portion_types?.is_custom
              ? "CUSTOM"
              : matchingEntry?.portion_types?.name?.toLowerCase().includes("half")
              ? "HALF"
              : "FULL";

            const hasPaneer = Boolean(menu?.has_paneer_special);
            const hasChicken = Boolean(menu?.has_chicken_special);
            const isSpecialMeal = Boolean(menu?.is_special || hasPaneer || hasChicken);
            const paneerPrice = menu?.paneer_price != null ? Number(menu.paneer_price) : 100;
            const chickenPrice = menu?.chicken_price != null ? Number(menu.chicken_price) : 120;

            let specialChoice: "paneer" | "chicken" | null = (matchingEntry?.special_choice as "paneer" | "chicken") || null;
            if (!specialChoice && isSpecialMeal) {
              if (matchingEntry?.override_note?.toLowerCase().includes("chicken")) specialChoice = "chicken";
              else if (matchingEntry?.override_note?.toLowerCase().includes("paneer")) specialChoice = "paneer";
              else if (hasPaneer && !hasChicken) specialChoice = "paneer";
              else if (hasChicken && !hasPaneer) specialChoice = "chicken";
              else if (defaultSpecialChoice) specialChoice = defaultSpecialChoice;
              else specialChoice = "paneer";
            }

            const specialPriceRupees = specialChoice === "chicken"
              ? chickenPrice
              : specialChoice === "paneer"
              ? paneerPrice
              : (menu?.special_price ? Number(menu.special_price) : 120);

            const applySurcharge = Boolean(menu?.apply_special_surcharge_to_monthly);

            return {
              id: matchingEntry?.id || `slot-${slot.id}`,
              slotId: slot.id,
              slotName,
              timing: `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`,
              cutoffTime24h: cutoff,
              isPreviousDay,
              cutoffType: slot.cutoff_type || "hours_before",
              status: entryStatus as "expected" | "skipped" | "eaten",
              portion: entryPortion as "HALF" | "FULL" | "CUSTOM",
              customPortionId: matchingEntry?.portion_types?.is_custom ? matchingEntry.portion_types.id : undefined,
              customPortionName: matchingEntry?.portion_types?.is_custom ? matchingEntry.portion_types.name : undefined,
              customPricePaise: matchingEntry?.portion_types?.is_custom ? matchingEntry.price_paise_snapshot : undefined,
              halfPricePaise: 6000,
              fullPricePaise: 8000,
              menuItems: Array.isArray(menu?.items) && menu.items.length > 0 ? menu.items : [],
              isSpecial: isSpecialMeal,
              hasPaneerSpecial: hasPaneer,
              hasChickenSpecial: hasChicken,
              paneerPriceRupees: paneerPrice,
              chickenPriceRupees: chickenPrice,
              specialChoice,
              specialLabel: menu?.special_label || "",
              specialPriceRupees,
              applySpecialSurchargeToMonthly: applySurcharge,
              specialPricePaise: menu?.special_price_paise || (specialPriceRupees * 100),
              specialOptedIn: Boolean(matchingEntry?.is_special_opt_in),
              enabledCustomOptions: available,
            };
          });

          setMeals(mapped);
          return;
        }

        // Fallback if no messSlots found but currentRealEntries exists
        if (currentRealEntries && currentRealEntries.length > 0) {
          const mapped = (currentRealEntries as any[]).map((entry) => {
            const slotName = entry.meal_slots?.name || "Meal";
            const menu = (dayMenus as any[])?.find(
              (dm) =>
                dm.slot_id === entry.slot_id ||
                dm.meal_slots?.name?.toLowerCase() === slotName.toLowerCase()
            );
            const enabledIds: string[] = menu?.enabled_custom_portion_ids || [];
            const available = ((customPortions as any[]) || [])
              .filter((cp) => enabledIds.includes(cp.id))
              .map((cp) => ({
                id: cp.id,
                name: cp.name,
                pricePaise: cp.price_paise,
              }));

            const startTime = entry.meal_slots?.start_time ? entry.meal_slots.start_time.substring(0, 5) : "12:30";
            const endTime = entry.meal_slots?.end_time ? entry.meal_slots.end_time.substring(0, 5) : "14:30";
            const isPreviousDay = entry.meal_slots?.cutoff_type === "previous_day_time";
            const cutoff = entry.meal_slots?.cutoff_time ? entry.meal_slots.cutoff_time.substring(0, 5) : computeSlotCutoffTime24h(entry.meal_slots);

            const hasPaneer = Boolean(menu?.has_paneer_special);
            const hasChicken = Boolean(menu?.has_chicken_special);
            const isSpecialMeal = Boolean(menu?.is_special || hasPaneer || hasChicken);
            const paneerPrice = menu?.paneer_price != null ? Number(menu.paneer_price) : 100;
            const chickenPrice = menu?.chicken_price != null ? Number(menu.chicken_price) : 120;

            let specialChoice: "paneer" | "chicken" | null = (entry.special_choice as "paneer" | "chicken") || null;
            if (!specialChoice && isSpecialMeal) {
              if (entry.override_note?.toLowerCase().includes("chicken")) specialChoice = "chicken";
              else if (entry.override_note?.toLowerCase().includes("paneer")) specialChoice = "paneer";
              else if (hasPaneer && !hasChicken) specialChoice = "paneer";
              else if (hasChicken && !hasPaneer) specialChoice = "chicken";
              else if (defaultSpecialChoice) specialChoice = defaultSpecialChoice;
              else specialChoice = "paneer";
            }

            const specialPriceRupees = specialChoice === "chicken"
              ? chickenPrice
              : specialChoice === "paneer"
              ? paneerPrice
              : (menu?.special_price ? Number(menu.special_price) : 120);

            const applySurcharge = Boolean(menu?.apply_special_surcharge_to_monthly);

            return {
              id: entry.id,
              slotId: entry.slot_id,
              slotName,
              timing: `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`,
              cutoffTime24h: cutoff,
              isPreviousDay,
              cutoffType: entry.meal_slots?.cutoff_type || "hours_before",
              status: (entry.status || "expected") as "expected" | "skipped" | "eaten",
              portion: (entry.portion_types?.is_custom ? "CUSTOM" : (entry.portion_types?.name?.toLowerCase().includes("half") ? "HALF" : "FULL")) as "HALF" | "FULL" | "CUSTOM",
              customPortionId: entry.portion_types?.is_custom ? entry.portion_types.id : undefined,
              customPortionName: entry.portion_types?.is_custom ? entry.portion_types.name : undefined,
              customPricePaise: entry.portion_types?.is_custom ? entry.price_paise_snapshot : undefined,
              halfPricePaise: 6000,
              fullPricePaise: 8000,
              menuItems: Array.isArray(menu?.items) && menu.items.length > 0 ? menu.items : [],
              isSpecial: isSpecialMeal,
              hasPaneerSpecial: hasPaneer,
              hasChickenSpecial: hasChicken,
              paneerPriceRupees: paneerPrice,
              chickenPriceRupees: chickenPrice,
              specialChoice,
              specialLabel: menu?.special_label || "",
              specialPriceRupees,
              applySpecialSurchargeToMonthly: applySurcharge,
              specialPricePaise: menu?.special_price_paise || (specialPriceRupees * 100),
              specialOptedIn: Boolean(entry.is_special_opt_in),
              enabledCustomOptions: available,
            };
          });

          setMeals(mapped);
          return;
        }

        setMeals([]);
      } catch (err) {
        console.warn("Failed to load customer day data:", err);
      }
    }
    loadDayData();

    // Supabase Realtime live sync for student meal entries with debounce
    let channel: any = null;
    let debounceTimer: any = null;
    try {
      const supabase = createClient();
      channel = supabase
        .channel(`customer-today-meals-${activeMembershipId}-${selectedDate}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "meal_entries",
            filter: `membership_id=eq.${activeMembershipId}`,
          },
          () => {
            if (debounceTimer) clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
              loadDayData();
            }, 300);
          }
        )
        .subscribe();
    } catch (err) {
      console.warn("Realtime meal subscription error:", err);
    }

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      if (channel) {
        try {
          const supabase = createClient();
          supabase.removeChannel(channel);
        } catch {}
      }
    };
  }, [selectedDate, activeMembershipId, activeMessId]);

  // Meals for Today
  const [meals, setMeals] = useState<any[]>([]);

  // Skip Confirmation Drawer State
  const [skipTargetMeal, setSkipTargetMeal] = useState<(typeof meals)[0] | null>(null);
  const [isSkipDrawerOpen, setIsSkipDrawerOpen] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);
  const [isPauseDrawerOpen, setIsPauseDrawerOpen] = useState(false);

  // Multi-day pause state
  const [pauseFromDate, setPauseFromDate] = useState("2026-12-01");
  const [pauseToDate, setPauseToDate] = useState("2026-12-05");

  // Open Skip BottomSheet
  const handleOpenSkip = (meal: (typeof meals)[0]) => {
    setSkipTargetMeal(meal);
    setIsSkipDrawerOpen(true);
  };

  // Confirm Skip Action (0ms Optimistic UI)
  const handleConfirmSkip = async () => {
    if (!skipTargetMeal) return;
    const targetMeal = skipTargetMeal;
    const prevStatus = targetMeal.status;

    // 0ms instant UI flip & drawer dismissal
    setIsSkipDrawerOpen(false);
    setMeals((prev) =>
      prev.map((m) =>
        m.id === targetMeal.id || (m.slotId && m.slotId === (targetMeal as any).slotId)
          ? { ...m, status: "skipped" }
          : m
      )
    );
    setSkipsSavedCount((prev) => prev + 1);

    try {
      const res = await toggleMealSkipAction({
        mealEntryId: targetMeal.id,
        currentStatus: prevStatus === "eaten" ? "expected" : prevStatus,
        cutoffTime24h: targetMeal.cutoffTime24h,
        dateStr: selectedDate,
        membershipId: activeMembershipId,
        slotName: targetMeal.slotName,
        slotId: (targetMeal as any).slotId,
        isPreviousDay: targetMeal.isPreviousDay,
      });

      if (!res.success) {
        // Rollback on server rejection
        setMeals((prev) =>
          prev.map((m) =>
            m.id === targetMeal.id || (m.slotId && m.slotId === (targetMeal as any).slotId)
              ? { ...m, status: prevStatus }
              : m
          )
        );
        setSkipsSavedCount((prev) => Math.max(0, prev - 1));
        setErrorMessage(res.message);
        setTimeout(() => setErrorMessage(""), 4500);
        return;
      }

      setFeedbackNotice(res.message);
      setTimeout(() => setFeedbackNotice(""), 3500);
    } catch (err: any) {
      // Rollback on network exception
      setMeals((prev) =>
        prev.map((m) =>
          m.id === targetMeal.id || (m.slotId && m.slotId === (targetMeal as any).slotId)
            ? { ...m, status: prevStatus }
            : m
        )
      );
      setSkipsSavedCount((prev) => Math.max(0, prev - 1));
      setErrorMessage(err?.message || "Failed to skip meal. Please try again.");
      setTimeout(() => setErrorMessage(""), 4500);
    }
  };

  // Undo Skip Action (0ms Optimistic UI)
  const handleUndoSkip = async (meal: (typeof meals)[0]) => {
    // 0ms instant UI flip
    setMeals((prev) =>
      prev.map((m) =>
        m.id === meal.id || (m.slotId && m.slotId === (meal as any).slotId)
          ? { ...m, status: "expected" }
          : m
      )
    );
    setSkipsSavedCount((prev) => Math.max(0, prev - 1));

    try {
      const res = await toggleMealSkipAction({
        mealEntryId: meal.id,
        currentStatus: "skipped",
        cutoffTime24h: meal.cutoffTime24h,
        dateStr: selectedDate,
        membershipId: activeMembershipId,
        slotName: meal.slotName,
        slotId: (meal as any).slotId,
        isPreviousDay: meal.isPreviousDay,
      });

      if (!res.success) {
        // Rollback on failure
        setMeals((prev) =>
          prev.map((m) =>
            m.id === meal.id || (m.slotId && m.slotId === (meal as any).slotId)
              ? { ...m, status: "skipped" }
              : m
          )
        );
        setSkipsSavedCount((prev) => prev + 1);
        setErrorMessage(res.message);
        setTimeout(() => setErrorMessage(""), 4500);
        return;
      }

      setFeedbackNotice(res.message);
      setTimeout(() => setFeedbackNotice(""), 3500);
    } catch (err: any) {
      // Rollback
      setMeals((prev) =>
        prev.map((m) =>
          m.id === meal.id || (m.slotId && m.slotId === (meal as any).slotId)
            ? { ...m, status: "skipped" }
            : m
        )
      );
      setSkipsSavedCount((prev) => prev + 1);
      setErrorMessage(err?.message || "Failed to undo skip.");
      setTimeout(() => setErrorMessage(""), 4500);
    }
  };

  // Change Portion Action (Half vs Full) (0ms Optimistic UI)
  const handlePortionSelect = async (mealId: string, portion: "HALF" | "FULL") => {
    const target = meals.find((m) => m.id === mealId);
    if (!target) return;
    const prevPortion = target.portion;
    const prevCustomId = target.customPortionId;
    const prevCustomName = target.customPortionName;
    const prevPricePaise = target.customPricePaise;

    // 0ms instant UI flip
    setMeals((prev) =>
      prev.map((m) =>
        m.id === mealId
          ? {
              ...m,
              portion,
              customPortionId: undefined,
              customPortionName: undefined,
              customPricePaise: undefined,
            }
          : m
      )
    );

    const res = await changeMealPortionAction({
      mealEntryId: mealId,
      newPortion: portion,
      cutoffTime24h: target.cutoffTime24h,
      dateStr: selectedDate,
      membershipId: activeMembershipId,
      slotName: target.slotName,
      slotId: (target as any).slotId,
    });

    if (!res.success) {
      // Rollback
      setMeals((prev) =>
        prev.map((m) =>
          m.id === mealId
            ? {
                ...m,
                portion: prevPortion,
                customPortionId: prevCustomId,
                customPortionName: prevCustomName,
                customPricePaise: prevPricePaise,
              }
            : m
        )
      );
      setErrorMessage(res.message);
      setTimeout(() => setErrorMessage(""), 4500);
      return;
    }

    setFeedbackNotice(res.message);
    setTimeout(() => setFeedbackNotice(""), 2500);
  };

  // Change Portion to Custom Special Thali
  const handleCustomPortionSelect = async (
    mealId: string,
    customOption: { id: string; name: string; pricePaise: number }
  ) => {
    const target = meals.find((m) => m.id === mealId);
    if (!target) return;

    const res = await changeMealPortionAction({
      mealEntryId: mealId,
      newPortion: "CUSTOM",
      customPortionId: customOption.id,
      customPortionName: customOption.name,
      pricePaise: customOption.pricePaise,
      cutoffTime24h: target.cutoffTime24h,
      dateStr: selectedDate,
      membershipId: activeMembershipId,
      slotName: target.slotName,
      slotId: (target as any).slotId,
    });

    if (!res.success) {
      setErrorMessage(res.message);
      setTimeout(() => setErrorMessage(""), 4500);
      return;
    }

    setMeals((prev) =>
      prev.map((m) =>
        m.id === mealId
          ? {
              ...m,
              portion: "CUSTOM",
              customPortionId: customOption.id,
              customPortionName: customOption.name,
              customPricePaise: customOption.pricePaise,
            }
          : m
      )
    );
    setFeedbackNotice(res.message);
    setTimeout(() => setFeedbackNotice(""), 2500);
  };

  // Switch Special Dish Choice (Paneer vs Chicken)
  const handleSpecialChoiceSelect = async (
    meal: any,
    choice: "paneer" | "chicken",
    saveAsDefault: boolean
  ) => {
    const scrollY = typeof window !== "undefined" ? window.scrollY : 0;

    // Optimistic UI update
    setMeals((prev) =>
      prev.map((m) =>
        m.id === meal.id || (m.slotId && m.slotId === meal.slotId)
          ? {
              ...m,
              specialChoice: choice,
              specialPriceRupees: choice === "chicken" ? m.chickenPriceRupees : m.paneerPriceRupees,
            }
          : m
      )
    );

    if (saveAsDefault) {
      setDefaultSpecialChoice(choice);
    }

    try {
      const res = await updateSpecialDishChoiceAction({
        mealEntryId: meal.id,
        choice,
        cutoffTime24h: meal.cutoffTime24h,
        dateStr: selectedDate,
        saveAsDefault,
        membershipId: activeMembershipId,
        slotId: meal.slotId,
        slotName: meal.slotName,
      });

      if (res.success) {
        if (res.data?.mealEntryId) {
          const newId = res.data.mealEntryId;
          setMeals((prev) =>
            prev.map((m) =>
              m.id === meal.id || (m.slotId && m.slotId === meal.slotId)
                ? { ...m, id: newId }
                : m
            )
          );
        }
        setFeedbackNotice(res.message);
        setTimeout(() => setFeedbackNotice(""), 3500);
      } else {
        setErrorMessage(res.message);
        setTimeout(() => setErrorMessage(""), 4500);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to switch special dish.");
      setTimeout(() => setErrorMessage(""), 4500);
    } finally {
      if (typeof window !== "undefined" && window.scrollY !== scrollY) {
        window.scrollTo({ top: scrollY, behavior: "instant" });
      }
    }
  };

  // Special Meal Opt-in Toggle Action
  const handleToggleSpecialOptIn = async (meal: (typeof meals)[0]) => {
    const nextOptIn = !meal.specialOptedIn;
    const res = await optInSpecialMealAction({
      mealEntryId: meal.id,
      optIn: nextOptIn,
      specialPricePaise: 12000,
      specialLabel: meal.specialLabel,
      cutoffTime24h: meal.cutoffTime24h,
      dateStr: selectedDate,
    });

    if (!res.success) {
      setErrorMessage(res.message);
      setTimeout(() => setErrorMessage(""), 4500);
      return;
    }

    setMeals((prev) =>
      prev.map((m) =>
        m.id === meal.id
          ? {
              ...m,
              specialOptedIn: nextOptIn,
              fullPricePaise: nextOptIn ? 12000 : 8000,
            }
          : m
      )
    );
    setFeedbackNotice(res.message);
    setTimeout(() => setFeedbackNotice(""), 3500);
  };

  // Apply Multi-Day Pause
  const handleApplyPause = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPauseDrawerOpen(false);

    const res = await applyCustomerPauseAction({
      membershipId: activeMembershipId,
      fromDate: pauseFromDate,
      toDate: pauseToDate,
      reason: "Vacation / Going Home",
    });

    if (res.success) {
      setMeals((prev) => prev.map((m) => ({ ...m, status: "skipped" })));
      setFeedbackNotice(res.message);
      setTimeout(() => setFeedbackNotice(""), 4500);
    } else {
      setErrorMessage(res.message);
      setTimeout(() => setErrorMessage(""), 4500);
    }
  };

  // Submit Payment Confirmation Form
  const handleNotifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(notifyAmount);
    if (isNaN(amt) || amt <= 0) return;

    try {
      const res = await reportPaymentClaimAction({
        membershipId: activeMembershipId,
        messId: activeMessId,
        amountPaise: Math.round(amt * 100),
        method: notifyMethod,
        referenceNote: notifyRef.trim() || undefined,
      });

      setIsNotifyPaidOpen(false);
      if (res.success) {
        setFeedbackNotice(`Payment of ₹${amt} notified to ${activeMessName} for verification.`);
        setTimeout(() => setFeedbackNotice(""), 4500);
      } else {
        setErrorMessage(res.message || "Failed to submit payment notification.");
        setTimeout(() => setErrorMessage(""), 4500);
      }
    } catch (err: any) {
      setIsNotifyPaidOpen(false);
      setErrorMessage(err?.message || "Failed to notify payment.");
      setTimeout(() => setErrorMessage(""), 4500);
    }
  };

  // Copy UPI ID
  const handleCopyUpi = () => {
    if (billBreakdown?.upiId && typeof navigator !== "undefined") {
      navigator.clipboard.writeText(billBreakdown.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    }
  };

  return (
    <AppShell
      role="customer"
      activeTab="today"
      messName={activeMessName || undefined}
      messCode={activeMessCode || undefined}
      userName={activeUserName || undefined}
    >
      <div className="space-y-4 max-w-lg mx-auto w-full">
        {feedbackNotice && (
          <Alert variant="success" onDismiss={() => setFeedbackNotice("")}>
            {feedbackNotice}
          </Alert>
        )}

        {errorMessage && (
          <Alert variant="danger" onDismiss={() => setErrorMessage("")}>
            {errorMessage}
          </Alert>
        )}

        {/* PROMINENT MONTHLY BILL DUE PAY CARD */}
        {billBreakdown && billBreakdown.totalDuePaise > 0 && (
          <Card className="p-4 border-[#FEDF89] bg-gradient-to-br from-[#FFFAEB] to-[#FFFDF5] shadow-xs rounded-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="amber" size="sm" className="font-bold uppercase tracking-wider text-[10px]">
                  <ReceiptText className="w-3 h-3 mr-1 inline" />
                  {t("monthlyBillDueCardTitle")}
                </Badge>
                <p className="text-xs text-[#475467] mt-1 font-medium">
                  {activeMessName} • {t("itemizedSummaryTitle")}
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-bold uppercase text-[#B45309] block">
                  {t("totalNetDueLabel")}
                </span>
                <span className="text-2xl font-black font-numeric text-[#B45309]">
                  {formatPaise(billBreakdown.totalDuePaise)}
                </span>
              </div>
            </div>

            {/* Itemized Summary */}
            <div className="mt-3 pt-3 border-t border-[#FEDF89]/60 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="bg-white/80 p-2 rounded-lg border border-[#FEDF89]/40">
                <span className="text-[10px] text-[#667085] block font-medium">{t("regularMealsLabel")}</span>
                <span className="font-bold font-numeric text-[#101828]">
                  {formatPaise(billBreakdown.regularPaise)}
                </span>
              </div>
              <div className="bg-white/80 p-2 rounded-lg border border-[#FEDF89]/40">
                <span className="text-[10px] text-[#667085] block font-medium">{t("specialMealsLabel")}</span>
                <span className="font-bold font-numeric text-[#101828]">
                  {formatPaise(billBreakdown.specialPaise)}
                </span>
              </div>
              <div className="bg-white/80 p-2 rounded-lg border border-[#FEDF89]/40">
                <span className="text-[10px] text-[#667085] block font-medium">{t("skipsDiscountLabel")}</span>
                <span className="font-bold font-numeric text-[#0F5132]">
                  -{formatPaise(billBreakdown.skipsPaise)}
                </span>
              </div>
              <div className="bg-white/80 p-2 rounded-lg border border-[#FEDF89]/40">
                <span className="text-[10px] text-[#667085] block font-medium">{t("paidAmountLabel")}</span>
                <span className="font-bold font-numeric text-[#0F5132]">
                  -{formatPaise(billBreakdown.paidPaise)}
                </span>
              </div>
            </div>

            {/* UPI info & Pay Button */}
            <div className="mt-3 pt-3 border-t border-[#FEDF89]/60 flex items-center justify-between gap-2 flex-wrap">
              {billBreakdown.upiId ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-bold text-[#344054] bg-white px-2 py-1 rounded border border-[#FEDF89]">
                    {billBreakdown.upiId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="text-xs font-bold text-[#B45309] hover:underline cursor-pointer"
                  >
                    {copiedUpi ? "Copied!" : "Copy"}
                  </button>
                  {billBreakdown.upiQrUrl && (
                    <button
                      type="button"
                      onClick={() => setIsQrModalOpen(true)}
                      className="text-xs font-bold text-[#0F5132] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Show QR
                    </button>
                  )}
                </div>
              ) : <div />}

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setNotifyAmount((billBreakdown.totalDuePaise / 100).toString());
                  setIsNotifyPaidOpen(true);
                }}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                className="text-xs font-bold bg-[#0F5132] hover:bg-[#0B3D26] text-white shadow-xs ml-auto"
              >
                Pay {formatPaise(billBreakdown.totalDuePaise)} / {t("iHavePaidButton")}
              </Button>
            </div>
          </Card>
        )}

        {/* 1. TOP SUMMARY STRIP: Compact 2-Column Metric Bar */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link href="/customer/passbook" className="block">
            <Card className="p-3.5 bg-white hover:border-[#0F5132]/40 transition-colors">
              <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider block">
                {t("monthDueLabel")}
              </span>
              <p className="text-xl font-black font-numeric text-[#0F5132] mt-0.5">
                {formatPaise(monthDuePaise)}
              </p>
              <span className="text-[10px] text-[#0F5132] font-semibold flex items-center gap-1 mt-0.5">
                <span>{t("navPassbook")}</span>
                <ChevronRight className="w-3 h-3" />
              </span>
            </Card>
          </Link>

          <Link href="/customer/calendar" className="block">
            <Card className="p-3.5 bg-white hover:border-[#0F5132]/40 transition-colors">
              <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider block">
                {t("mealsEatenCount")}
              </span>
              <p className="text-xl font-black font-numeric text-[#101828] mt-0.5">
                {mealsEatenCount}
              </p>
              <span className="text-[10px] text-[#475467] font-medium flex items-center gap-1 mt-0.5">
                <span>{skipsSavedCount} {t("skipsSavedCount")}</span>
                <ChevronRight className="w-3 h-3" />
              </span>
            </Card>
          </Link>
        </div>

        {/* 2. HORIZONTAL 7-DAY DATE PILL STRIP */}
        <div className="overflow-x-auto pb-1 scrollbar-none">
          <div className="flex items-center gap-1.5 min-w-max">
            {dateStrip.map((day) => {
              const isSelected = selectedDate === day.dateStr;
              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(day.dateStr)}
                  className={cn(
                    "px-3 py-2 rounded-xl border text-center transition-all flex flex-col items-center justify-center min-w-[58px] touch-target",
                    isSelected
                      ? "bg-[#0F5132] text-white border-[#0F5132] shadow-sm"
                      : "bg-white text-[#475467] border-[#E4E7EC] hover:bg-[#F9FAFB]"
                  )}
                >
                  <span
                    className={cn(
                      "text-[10px] font-bold uppercase",
                      isSelected ? "text-[#A7F3D0]" : "text-[#667085]"
                    )}
                  >
                    {day.isToday
                      ? "Today"
                      : day.isYesterday
                      ? "Y'day"
                      : day.isTomorrow
                      ? "T'row"
                      : day.dayName}
                  </span>
                  <span className="text-base font-black font-numeric leading-none mt-1">
                    {day.dayNum}
                  </span>
                  {/* Status dot */}
                  <span
                    className={cn(
                      "w-1.5 h-1.5 rounded-full mt-1",
                      isSelected ? "bg-[#A7F3D0]" : day.dotColor
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. MEAL CARDS (Morning / Lunch / Dinner) */}
        <div className="space-y-4">
          {!activeMembershipId ? (
            <div className="p-8 text-center text-xs text-[#667085] bg-white rounded-xl border border-[#E4E7EC]">
              Loading your mess schedule...
            </div>
          ) : meals.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#667085] bg-white rounded-xl border border-[#E4E7EC]">
              No meals scheduled for this date.
            </div>
          ) : (
            meals.map((meal) => {
            const cutoff = getMealCutoffStatus(
              meal.cutoffTime24h,
              undefined,
              selectedDate,
              meal.isPreviousDay
            );
            const isCutoffPassed = meal.status === "eaten" || cutoff.isPassed;

            const currentPrice =
              meal.status === "skipped"
                ? 0
                : meal.portion === "FULL"
                ? meal.fullPricePaise
                : meal.halfPricePaise;

            return (
              <Card
                key={meal.slotId || meal.id}
                elevated
                className="overflow-hidden border-[#D0D5DD]/80"
              >
                {/* Meal Header */}
                <div className="p-4 bg-[#0F5132] text-white flex items-center justify-between">
                  <div>
                    <span className="text-[11px] uppercase font-bold tracking-wider text-[#A7F3D0] block">
                      {meal.slotName} Slot
                    </span>
                    <h3 className="text-base font-bold text-white">
                      {activeMessName || "Kitchen"}
                    </h3>
                  </div>

                  <div className="text-right">
                    <Badge
                      variant={
                        meal.status === "eaten"
                          ? "emerald"
                          : meal.status === "expected"
                          ? "emerald"
                          : "danger"
                      }
                      size="sm"
                      dot
                      className="font-numeric"
                      suppressHydrationWarning
                    >
                      {meal.status === "eaten"
                        ? "Eaten (Delivered)"
                        : meal.status === "expected"
                        ? "Expected (Confirmed)"
                        : "Meal Skipped"}
                    </Badge>
                    <p className="text-[10px] text-white/70 font-numeric mt-0.5">
                      {meal.timing}
                    </p>
                  </div>
                </div>

                {/* Cutoff Warning or Lock Banner */}
                {meal.status !== "eaten" && (
                  <div
                    suppressHydrationWarning
                    className={cn(
                      "px-3.5 py-2 flex items-center justify-between text-xs font-semibold border-b",
                      isCutoffPassed
                        ? "bg-[#F2F4F7] text-[#667085] border-[#E4E7EC]"
                        : "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
                    )}
                  >
                    <div className="flex items-center gap-1.5" suppressHydrationWarning>
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span suppressHydrationWarning>
                        {isCutoffPassed
                          ? `Cutoff closed at ${cutoff.formattedCutoffTime}`
                          : `${cutoff.formattedRemaining} • ${cutoff.formattedCutoffTime}`}
                      </span>
                    </div>
                    <span suppressHydrationWarning className="text-[10px] bg-white/80 px-2 py-0.5 rounded font-bold border border-current">
                      {isCutoffPassed ? "Locked" : "Editable"}
                    </span>
                  </div>
                )}

                {/* Special Meal Price Announcement Banner */}
                {meal.isSpecial && (
                  <div className="p-3.5 bg-[#FEF3C7] border-b border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-[#92400E]">
                    <div className="flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-[#78350F]">
                            {meal.specialLabel || (language === "hi" ? "विशेष दावत थाली" : language === "mr" ? "विशेष मेजवानी थाळी" : "Special Feast Meal")}
                          </span>
                          <Badge
                            variant={isMonthlyPlan && !meal.applySpecialSurchargeToMonthly ? "emerald" : "amber"}
                            size="sm"
                            className="font-bold text-[11px] px-2 py-0.5"
                          >
                            {isMonthlyPlan
                              ? meal.applySpecialSurchargeToMonthly
                                ? (language === "hi"
                                    ? `विशेष • +₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} अतिरिक्त`
                                    : language === "mr"
                                    ? `विशेष • +₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} जादा`
                                    : `Special • +₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} Extra`)
                                : (language === "hi"
                                    ? "विशेष भोजन • शामिल (₹0)"
                                    : language === "mr"
                                    ? "विशेष जेवण • समाविष्ट (₹0)"
                                    : "Special Meal • Included (₹0)")
                              : (language === "hi"
                                  ? `विशेष भोजन • ₹${meal.specialPriceRupees || 120}`
                                  : language === "mr"
                                  ? `विशेष जेवण • ₹${meal.specialPriceRupees || 120}`
                                  : `Special Meal • ₹${meal.specialPriceRupees || 120}`)}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-[#92400E] mt-0.5 leading-snug">
                          {isMonthlyPlan
                            ? meal.applySpecialSurchargeToMonthly
                              ? (language === "hi"
                                  ? `मासिक प्लान में +₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} अतिरिक्त जुड़ेगा। नहीं खाना तो कटऑफ से पहले छोड़ें।`
                                  : language === "mr"
                                  ? `मासिक योजनेमध्ये +₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} जादा आकारले जाईल. नको असल्यास कटऑफपूर्वी वगळा.`
                                  : `+₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} surcharge billed on your monthly statement. Skip before cutoff if not dining.`)
                              : (language === "hi"
                                  ? "मासिक प्लान के छात्रों के लिए यह विशेष भोजन पूरी तरह शामिल है (₹0)।"
                                  : language === "mr"
                                  ? "मासिक योजनेच्या विद्यार्थ्यांसाठी हे विशेष जेवण पूर्णपणे समाविष्ट आहे (₹0)."
                                  : "Included with zero extra charge for active monthly plan members.")
                            : (language === "hi"
                                ? `पे-पर-मील दर: ₹${meal.specialPriceRupees || 120}/थाली। नहीं खाना तो समय से पहले छोड़ें।`
                                : language === "mr"
                                ? `पे-पर-मील दर: ₹${meal.specialPriceRupees || 120}/थाळी. नको असल्यास वेळेपूर्वी वगळा.`
                                : `Single plate rate: ₹${meal.specialPriceRupees || 120}. Skip before cutoff if not eating.`)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Menu Items */}
                <div className="p-4 space-y-3.5">
                  <div className="p-3 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC] text-xs text-[#101828] space-y-1">
                    <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block mb-1">
                      Today&apos;s Dishes
                    </span>
                    {meal.menuItems && meal.menuItems.length > 0 ? (
                      meal.menuItems.map((dish: string, i: number) => (
                        <p key={i} className="font-medium">
                          • {dish}
                        </p>
                      ))
                    ) : (
                      <p className="text-[#667085] italic text-[11px]">
                        Menu not published for this slot yet.
                      </p>
                    )}
                  </div>

                  {/* DIET / SPECIAL DISH SELECTION SECTION */}
                  {meal.isSpecial ? (
                    <div>
                      {meal.hasPaneerSpecial && meal.hasChickenSpecial ? (
                        defaultSpecialChoice === null ? (
                          /* First-time prompt to select default preference */
                          <div className="p-4 rounded-xl bg-amber-50 border-2 border-amber-300 space-y-3">
                            <div>
                              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>{t("firstTimeSpecialPromptTitle") || "Choose Your Default Special Dish"}</span>
                              </div>
                              <p className="text-[11px] text-amber-800 mt-0.5 leading-snug">
                                {t("firstTimeSpecialPromptSubtitle") || "Select Paneer or Chicken. You can switch daily before cutoff or in Settings."}
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                disabled={meal.status === "skipped" || isCutoffPassed}
                                onClick={() => handleSpecialChoiceSelect(meal, "paneer", true)}
                                className={cn(
                                  "p-3 rounded-xl text-left transition-all touch-target select-none min-h-[64px] flex flex-col justify-between",
                                  meal.specialChoice === "paneer" && meal.status !== "skipped"
                                    ? "bg-[#ECFDF3] border-2 border-[#0F5132] ring-1 ring-[#0F5132] shadow-xs"
                                    : "bg-white border border-slate-200 hover:border-slate-300",
                                  (meal.status === "skipped" || isCutoffPassed) && "opacity-50 cursor-not-allowed"
                                )}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className={cn("text-xs", meal.specialChoice === "paneer" && meal.status !== "skipped" ? "font-black text-[#0F5132]" : "font-semibold text-slate-700")}>
                                    {t("paneerSpecial") || "Paneer Special"}
                                  </span>
                                  {meal.specialChoice === "paneer" && meal.status !== "skipped" && (
                                    <Check className="w-4 h-4 text-[#0F5132]" />
                                  )}
                                </div>
                                <div className="flex items-center justify-between w-full mt-1.5 text-[11px]">
                                  <span className="font-numeric font-bold text-slate-700">
                                    {isMonthlyPlan
                                      ? meal.applySpecialSurchargeToMonthly
                                        ? `+₹${Math.max(0, meal.paneerPriceRupees - 80)}`
                                        : "₹0"
                                      : `₹${meal.paneerPriceRupees}`}
                                  </span>
                                  <Badge variant="emerald" size="sm" className="text-[9px] py-0 px-1">100% Veg</Badge>
                                </div>
                              </button>

                              <button
                                type="button"
                                disabled={meal.status === "skipped" || isCutoffPassed}
                                onClick={() => handleSpecialChoiceSelect(meal, "chicken", true)}
                                className={cn(
                                  "p-3 rounded-xl text-left transition-all touch-target select-none min-h-[64px] flex flex-col justify-between",
                                  meal.specialChoice === "chicken" && meal.status !== "skipped"
                                    ? "bg-amber-50 border-2 border-amber-600 ring-1 ring-amber-600 shadow-xs"
                                    : "bg-white border border-slate-200 hover:border-slate-300",
                                  (meal.status === "skipped" || isCutoffPassed) && "opacity-50 cursor-not-allowed"
                                )}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className={cn("text-xs", meal.specialChoice === "chicken" && meal.status !== "skipped" ? "font-black text-amber-900" : "font-semibold text-slate-700")}>
                                    {t("chickenSpecial") || "Chicken Special"}
                                  </span>
                                  {meal.specialChoice === "chicken" && meal.status !== "skipped" && (
                                    <Check className="w-4 h-4 text-amber-700" />
                                  )}
                                </div>
                                <div className="flex items-center justify-between w-full mt-1.5 text-[11px]">
                                  <span className="font-numeric font-bold text-slate-700">
                                    {isMonthlyPlan
                                      ? meal.applySpecialSurchargeToMonthly
                                        ? `+₹${Math.max(0, meal.chickenPriceRupees - 80)}`
                                        : "₹0"
                                      : `₹${meal.chickenPriceRupees}`}
                                  </span>
                                  <Badge variant="amber" size="sm" className="text-[9px] py-0 px-1">Non-Veg</Badge>
                                </div>
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* 1-Tap Per-Day Switcher when default exists */
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-semibold text-[#344054] flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                                <span>{t("selectSpecialDish") || "Select Special Dish"}</span>
                              </label>
                              <span className="text-[11px] text-slate-500">
                                {isCutoffPassed ? "Locked" : "1-tap switch before cutoff"}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              {/* Paneer Option */}
                              <button
                                type="button"
                                disabled={meal.status === "skipped" || isCutoffPassed}
                                onClick={() => handleSpecialChoiceSelect(meal, "paneer", false)}
                                className={cn(
                                  "p-3 rounded-xl text-left transition-all touch-target select-none flex flex-col justify-between min-h-[64px]",
                                  meal.specialChoice === "paneer" && meal.status !== "skipped"
                                    ? "bg-[#ECFDF3] border-2 border-[#0F5132] shadow-sm ring-1 ring-[#0F5132]"
                                    : "bg-white border border-[#E4E7EC] hover:bg-[#F9FAFB]",
                                  (meal.status === "skipped" || isCutoffPassed) && "opacity-50 cursor-not-allowed"
                                )}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className={cn("text-xs", meal.specialChoice === "paneer" && meal.status !== "skipped" ? "font-black text-[#0F5132]" : "font-semibold text-slate-700")}>
                                    {t("paneerSpecial") || "Paneer Special"}
                                  </span>
                                  {meal.specialChoice === "paneer" && meal.status !== "skipped" && (
                                    <Check className="w-4 h-4 text-[#0F5132]" />
                                  )}
                                </div>
                                <div className="flex items-center justify-between w-full mt-1.5 text-[11px]">
                                  <span className="font-numeric font-bold text-slate-700">
                                    {isMonthlyPlan
                                      ? meal.applySpecialSurchargeToMonthly
                                        ? `+₹${Math.max(0, meal.paneerPriceRupees - 80)}`
                                        : "₹0"
                                      : `₹${meal.paneerPriceRupees}`}
                                  </span>
                                  {meal.specialChoice === "paneer" && meal.status !== "skipped" && (
                                    <Badge variant="emerald" size="sm" className="text-[9px] py-0 px-1">Selected</Badge>
                                  )}
                                </div>
                              </button>

                              {/* Chicken Option */}
                              <button
                                type="button"
                                disabled={meal.status === "skipped" || isCutoffPassed}
                                onClick={() => handleSpecialChoiceSelect(meal, "chicken", false)}
                                className={cn(
                                  "p-3 rounded-xl text-left transition-all touch-target select-none flex flex-col justify-between min-h-[64px]",
                                  meal.specialChoice === "chicken" && meal.status !== "skipped"
                                    ? "bg-amber-50 border-2 border-amber-600 shadow-sm ring-1 ring-amber-600"
                                    : "bg-white border-[#E4E7EC] hover:bg-[#F9FAFB]",
                                  (meal.status === "skipped" || isCutoffPassed) && "opacity-50 cursor-not-allowed"
                                )}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className={cn("text-xs", meal.specialChoice === "chicken" && meal.status !== "skipped" ? "font-black text-amber-900" : "font-semibold text-slate-700")}>
                                    {t("chickenSpecial") || "Chicken Special"}
                                  </span>
                                  {meal.specialChoice === "chicken" && meal.status !== "skipped" && (
                                    <Check className="w-4 h-4 text-amber-700" />
                                  )}
                                </div>
                                <div className="flex items-center justify-between w-full mt-1.5 text-[11px]">
                                  <span className="font-numeric font-bold text-slate-700">
                                    {isMonthlyPlan
                                      ? meal.applySpecialSurchargeToMonthly
                                        ? `+₹${Math.max(0, meal.chickenPriceRupees - 80)}`
                                        : "₹0"
                                      : `₹${meal.chickenPriceRupees}`}
                                  </span>
                                  {meal.specialChoice === "chicken" && meal.status !== "skipped" && (
                                    <Badge variant="amber" size="sm" className="text-[9px] py-0 px-1">Selected</Badge>
                                  )}
                                </div>
                              </button>
                            </div>
                          </div>
                        )
                      ) : (
                        /* Single Special Active */
                        <div className="p-3.5 rounded-xl border bg-amber-50/60 border-amber-200 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                            <div>
                              <span className="font-bold text-xs text-slate-900 block">
                                {meal.hasPaneerSpecial
                                  ? (t("paneerSpecial") || "Paneer Special")
                                  : meal.hasChickenSpecial
                                  ? (t("chickenSpecial") || "Chicken Special")
                                  : (meal.specialLabel || "Special Feast Meal")}
                              </span>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                {isMonthlyPlan
                                  ? meal.applySpecialSurchargeToMonthly
                                    ? `+₹${Math.max(0, (meal.hasPaneerSpecial ? meal.paneerPriceRupees : meal.chickenPriceRupees || 120) - 80)} extra on statement`
                                    : "Included in your monthly package (₹0 extra)"
                                  : `Pay-per-meal: ₹${meal.hasPaneerSpecial ? meal.paneerPriceRupees : meal.chickenPriceRupees || 120}`}
                              </p>
                            </div>
                          </div>
                          <Badge variant="emerald" size="sm">Confirmed</Badge>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Standard Non-Special Day: Half Diet & Full Diet Buttons */
                    <div>
                      <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                        Select Your Diet Portion
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={meal.status === "skipped" || isCutoffPassed}
                          onClick={() => handlePortionSelect(meal.id, "HALF")}
                          className={cn(
                            "h-12 rounded-lg border font-bold text-xs flex items-center justify-between px-3.5 transition-all touch-target select-none",
                            meal.portion === "HALF" && meal.status !== "skipped"
                              ? "bg-[#ECFDF3] border-[#0F5132] text-[#0F5132] shadow-xs ring-1 ring-[#0F5132]"
                              : "bg-white border-[#D0D5DD] text-[#475467] hover:bg-[#F9FAFB]",
                            (meal.status === "skipped" || isCutoffPassed) &&
                              "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <span>Half Diet</span>
                          <span className="font-numeric">{formatPaise(meal.halfPricePaise)}</span>
                        </button>

                        <button
                          type="button"
                          disabled={meal.status === "skipped" || isCutoffPassed}
                          onClick={() => handlePortionSelect(meal.id, "FULL")}
                          className={cn(
                            "h-12 rounded-lg border font-bold text-xs flex items-center justify-between px-3.5 transition-all touch-target select-none",
                            meal.portion === "FULL" && meal.status !== "skipped"
                              ? "bg-[#ECFDF3] border-[#0F5132] text-[#0F5132] shadow-xs ring-1 ring-[#0F5132]"
                              : "bg-white border-[#D0D5DD] text-[#475467] hover:bg-[#F9FAFB]",
                            (meal.status === "skipped" || isCutoffPassed) &&
                              "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <span>Full Diet</span>
                          <span className="font-numeric">{formatPaise(meal.fullPricePaise)}</span>
                        </button>
                      </div>

                      {/* Dynamic More Options / Special Thali Dropdown */}
                      {meal.enabledCustomOptions && meal.enabledCustomOptions.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-dashed border-[#E4E7EC]">
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-semibold text-[#667085]">
                              More Options / Special Thali
                            </label>
                            {meal.portion === "CUSTOM" && (
                              <button
                                type="button"
                                onClick={() => handlePortionSelect(meal.id, "FULL")}
                                className="text-[10px] text-[#0F5132] font-semibold hover:underline"
                              >
                                Reset to Standard Diet
                              </button>
                            )}
                          </div>
                          <div className="relative">
                            <select
                              disabled={meal.status === "skipped" || isCutoffPassed}
                              value={meal.portion === "CUSTOM" ? meal.customPortionId || "" : ""}
                              onChange={(e) => {
                                const selectedId = e.target.value;
                                if (!selectedId) {
                                  handlePortionSelect(meal.id, "FULL");
                                  return;
                                }
                                const opt = meal.enabledCustomOptions?.find((o: any) => o.id === selectedId);
                                if (opt) {
                                  handleCustomPortionSelect(meal.id, opt);
                                }
                              }}
                              className={cn(
                                "w-full h-10 px-3 pr-10 rounded-lg border text-xs font-semibold appearance-none [appearance:none] [-webkit-appearance:none] [-moz-appearance:none] bg-none [&::-ms-expand]:hidden bg-white transition-all cursor-pointer",
                                meal.portion === "CUSTOM"
                                  ? "bg-[#ECFDF3] border-[#0F5132] text-[#0F5132] ring-1 ring-[#0F5132]"
                                  : "border-[#D0D5DD] text-[#344054] hover:border-[#98A2B3]",
                                (meal.status === "skipped" || isCutoffPassed) && "opacity-50 cursor-not-allowed"
                              )}
                            >
                              <option value="">
                                {meal.portion === "CUSTOM"
                                  ? `Selected: ${meal.customPortionName} (${formatPaise(meal.customPricePaise || 0)})`
                                  : "Choose a special option..."}
                              </option>
                              {meal.enabledCustomOptions.map((opt: any) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.name} — {formatPaise(opt.pricePaise)}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-[#667085] absolute right-2.5 top-3 pointer-events-none" />
                          </div>
                          {meal.portion === "CUSTOM" && (
                            <div className="mt-1 text-[11px] font-medium text-[#0F5132] flex items-center justify-between">
                              <span>Active: {meal.customPortionName}</span>
                              <span className="font-numeric font-bold">{formatPaise(meal.customPricePaise || 0)}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Full-Width Action Button (48px Touch Target) */}
                  <div className="pt-1 space-y-2">
                    {meal.isSpecial && meal.status === "expected" && (
                      <div className="flex items-center justify-between p-2 rounded-lg bg-amber-50/80 border border-amber-200 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-amber-900">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          <span>
                            {isMonthlyPlan
                              ? meal.applySpecialSurchargeToMonthly
                                ? (language === "hi"
                                    ? `विशेष • +₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} अतिरिक्त`
                                    : language === "mr"
                                    ? `विशेष • +₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} जादा`
                                    : `Special • +₹${Math.max(0, (meal.specialPriceRupees || 120) - 80)} Extra`)
                                : (language === "hi"
                                    ? "विशेष भोजन • शामिल (₹0)"
                                    : language === "mr"
                                    ? "विशेष जेवण • समाविष्ट (₹0)"
                                    : "Special Meal • Included (₹0)")
                              : (language === "hi"
                                  ? `विशेष भोजन • ₹${meal.specialPriceRupees || 120}`
                                  : language === "mr"
                                  ? `विशेष जेवण • ₹${meal.specialPriceRupees || 120}`
                                  : `Special Meal • ₹${meal.specialPriceRupees || 120}`)}
                          </span>
                        </div>
                        <span className="text-[11px] text-amber-700 font-medium">
                          {isCutoffPassed ? "Locked" : (language === "hi" ? "नहीं खाना तो नीचे छोड़ें" : language === "mr" ? "नको असल्यास खाली वगळा" : "Skip below if not dining")}
                        </span>
                      </div>
                    )}
                    {meal.status === "eaten" ? (
                      <div className="p-3 bg-[#ECFDF3] border border-[#A7F3D0] rounded-lg text-center text-xs font-bold text-[#0F5132]">
                        Meal Delivered &amp; Enjoyed
                      </div>
                    ) : meal.status === "skipped" ? (
                      <Button
                        variant="primary"
                        size="lg"
                        className="w-full h-12 text-sm font-bold"
                        onClick={() => handleUndoSkip(meal)}
                        disabled={isCutoffPassed}
                        leftIcon={<RotateCcw className="w-4 h-4" />}
                      >
                        {getUndoSkipLabel(meal.slotName)}
                      </Button>
                    ) : (
                      <Button
                        variant="danger"
                        size="lg"
                        className="w-full h-12 text-sm font-bold bg-[#B42318] hover:bg-[#912018]"
                        onClick={() => handleOpenSkip(meal)}
                        disabled={isCutoffPassed}
                        leftIcon={<XCircle className="w-4 h-4" />}
                      >
                        {isCutoffPassed ? t("cutoffPassed") : getSkipLabel(meal.slotName)}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          }))}
        </div>

        {/* Multi-Day Skip & Pause Drawer Trigger */}
        <div className="pt-2">
          <Button
            variant="secondary"
            size="lg"
            className="w-full h-12 border-[#D0D5DD] text-xs font-bold text-[#344054] hover:bg-[#F2F4F7]"
            onClick={() => setIsPauseDrawerOpen(true)}
            leftIcon={<PauseCircle className="w-4 h-4 text-[#175CD3]" />}
          >
            {t("vacationPauseButton")}
          </Button>
        </div>
      </div>

      {/* Skip Confirmation BottomSheet */}
      <BottomSheet
        isOpen={isSkipDrawerOpen}
        onClose={() => {
          if (!isSkipping) setIsSkipDrawerOpen(false);
        }}
        title={t("confirmSkipTitle")}
        description={`${t("confirmSkipTitle")} - ${skipTargetMeal?.slotName}`}
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#78350F] space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-[#B45309]">
              <Clock className="w-4 h-4" />
              <span>{t("skipCutoffLabel")}: {skipTargetMeal?.isPreviousDay ? `${t("previousDay")} • ` : ""}{formatTime12h(skipTargetMeal?.cutoffTime24h || "")} IST</span>
            </p>
            <p>
              {language === "hi"
                ? "इस भोजन के लिए ₹0 काटे जाएंगे। रसोई में थालियों की गिनती तुरंत कम हो जाएगी।"
                : language === "mr"
                ? "या जेवणासाठी ₹0 आकारले जातील. स्वयंपाकघरातील ताटांची संख्या लगेच कमी होईल."
                : "₹0 will be debited for this meal. The kitchen headcount will be decremented immediately."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="lg"
              disabled={isSkipping}
              onClick={() => setIsSkipDrawerOpen(false)}
            >
              {t("cancelButton")}
            </Button>
            <Button
              variant="danger"
              size="lg"
              disabled={isSkipping}
              isLoading={isSkipping}
              onClick={handleConfirmSkip}
            >
              {isSkipping ? t("loading") : t("confirmSkipButton")}
            </Button>
          </div>
        </div>
      </BottomSheet>

      {/* Multi-Day Pause Drawer */}
      <BottomSheet
        isOpen={isPauseDrawerOpen}
        onClose={() => setIsPauseDrawerOpen(false)}
        title="Going Home / Pause Plan"
        description="Freeze daily meals and dues while traveling or during semester holidays."
      >
        <form onSubmit={handleApplyPause} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Pause From"
              type="date"
              value={pauseFromDate}
              onChange={(e) => setPauseFromDate(e.target.value)}
              required
            />
            <Input
              label="Pause To"
              type="date"
              value={pauseToDate}
              onChange={(e) => setPauseToDate(e.target.value)}
              required
            />
          </div>

          <div className="p-3 bg-[#EFF8FF] border border-[#B2DDFF] rounded-xl text-xs text-[#175CD3]">
            During this date range, all meal slots are automatically skipped with zero charges.
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setIsPauseDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="min-h-[48px] h-auto py-2.5 px-4 text-center whitespace-normal leading-snug"
            >
              Confirm Vacation Pause
            </Button>
          </div>
        </form>
      </BottomSheet>

      {/* UPI QR CODE MODAL */}
      <BottomSheet
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        title="Scan UPI QR Code"
      >
        <div className="p-4 text-center space-y-4">
          <div className="text-xs text-[#475467]">
            Scan with any UPI app (Google Pay, PhonePe, Paytm) to pay <strong>{activeMessName}</strong>
          </div>

          <div className="w-56 h-56 mx-auto bg-white p-3 rounded-2xl border-2 border-[#0F5132] shadow-sm flex flex-col items-center justify-center overflow-hidden">
            {billBreakdown?.upiQrUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={billBreakdown.upiQrUrl}
                alt="UPI QR Standee"
                className="w-full h-full object-contain"
              />
            ) : (
              <svg className="w-44 h-44" viewBox="0 0 100 100" fill="#0F5132">
                <rect x="0" y="0" width="30" height="30" fill="#0F5132" rx="4" />
                <rect x="6" y="6" width="18" height="18" fill="white" rx="2" />
                <rect x="10" y="10" width="10" height="10" fill="#0F5132" />

                <rect x="70" y="0" width="30" height="30" fill="#0F5132" rx="4" />
                <rect x="76" y="6" width="18" height="18" fill="white" rx="2" />
                <rect x="80" y="10" width="10" height="10" fill="#0F5132" />

                <rect x="0" y="70" width="30" height="30" fill="#0F5132" rx="4" />
                <rect x="6" y="76" width="18" height="18" fill="white" rx="2" />
                <rect x="10" y="80" width="10" height="10" fill="#0F5132" />

                <circle cx="50" cy="50" r="12" fill="#B45309" />
                <rect x="36" y="10" width="8" height="8" />
                <rect x="56" y="10" width="8" height="8" />
                <rect x="10" y="45" width="8" height="8" />
                <rect x="75" y="45" width="8" height="8" />
                <rect x="40" y="70" width="8" height="8" />
                <rect x="65" y="75" width="8" height="8" />
              </svg>
            )}
          </div>

          <div className="font-mono text-xs font-bold text-[#101828] bg-[#F2F4F7] py-1.5 px-3 rounded-lg inline-block">
            {billBreakdown?.upiId}
          </div>

          <Button
            variant="secondary"
            className="w-full text-xs font-bold"
            onClick={() => setIsQrModalOpen(false)}
          >
            Close QR View
          </Button>
        </div>
      </BottomSheet>

      {/* NOTIFY OWNER PAYMENT MODAL */}
      <BottomSheet
        isOpen={isNotifyPaidOpen}
        onClose={() => setIsNotifyPaidOpen(false)}
        title="Notify Payment"
      >
        <form onSubmit={handleNotifyPayment} className="space-y-4">
          <div className="text-xs text-[#475467]">
            Submit your payment reference so {activeMessName} can verify and update your passbook.
          </div>

          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1">
              Amount Paid (₹)
            </label>
            <Input
              type="number"
              min="1"
              value={notifyAmount}
              onChange={(e) => setNotifyAmount(e.target.value)}
              required
              className="font-numeric font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1">
              Payment Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["upi", "cash"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setNotifyMethod(mode)}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border uppercase tracking-wider transition-all ${
                    notifyMethod === mode
                      ? "bg-[#0F5132] text-white border-[#0F5132]"
                      : "bg-white text-[#344054] border-[#D0D5DD]"
                  }`}
                >
                  {mode === "upi" ? "UPI (GPay / PhonePe)" : "Cash in Hand"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1">
              UPI Reference No / Note (Optional)
            </label>
            <Input
              type="text"
              placeholder="e.g. 12-digit UTR or 'Handed cash to mess owner'"
              value={notifyRef}
              onChange={(e) => setNotifyRef(e.target.value)}
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsNotifyPaidOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold"
            >
              Send Confirmation
            </Button>
          </div>
        </form>
      </BottomSheet>
    </AppShell>
  );
}

export default function CustomerTodayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] p-8 text-center text-xs text-[#667085]">
          Loading today&apos;s meals...
        </div>
      }
    >
      <CustomerTodayContent />
    </Suspense>
  );
}
