"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveOwnerMess, OwnerAuthContext } from "@/lib/domain/authGuards";
import {
  UtensilsCrossed,
  Sparkles,
  Copy,
  Save,
  Send,
  Calendar,
  CheckCircle2,
  Plus,
  Trash2,
  Layers,
  Clock,
  ArrowRight,
  Info,
  ChefHat,
  Share2,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatPaise, rupeesToPaise } from "@/lib/domain/currency";
import { formatTime12h, formatTimeRange12h } from "@/lib/utils/timeFormat";
import { getActiveOwnerMessId } from "@/lib/domain/ownerHelper";
import { saveDailyMenuAction } from "@/app/actions/menuActions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { getTodayIST, addDaysIST, formatDatePartsIST } from "@/lib/utils/date";
import { cn } from "@/lib/utils";

interface SlotMenu {
  slotId: string;
  slotName: string;
  timing: string;
  itemsText: string;
  isSpecial: boolean;
  specialLabel: string;
  specialPriceRupees: string;
  applySpecialSurchargeToMonthly?: boolean;
  hasPaneerSpecial?: boolean;
  paneerPriceRupees?: string;
  hasChickenSpecial?: boolean;
  chickenPriceRupees?: string;
  note: string;
  isPublished: boolean;
  enabledCustomPortionIds: string[];
}

export interface CustomPortionOption {
  id: string;
  slotName: "Lunch" | "Dinner";
  name: string;
  pricePaise: number;
}

// 7-day strip generator starting from current date in Asia/Kolkata IST
function generateSevenDays() {
  const todayStr = getTodayIST();
  const list = [];
  for (let i = 0; i < 7; i++) {
    const dateStr = addDaysIST(todayStr, i);
    const parts = formatDatePartsIST(dateStr);
    list.push({
      dateStr,
      dayName: parts.dayShort,
      dayNum: parseInt(parts.dayNum, 10),
      monthName: parts.monthShort,
      isToday: i === 0,
    });
  }
  return list;
}

function OwnerMenuContent() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const [ownerCtx, setOwnerCtx] = useState<OwnerAuthContext | null>(null);
  const [activeMessId, setActiveMessId] = useState("");
  const [dateStrip, setDateStrip] = useState(() => generateSevenDays());
  const [selectedDate, setSelectedDate] = useState(() => getTodayIST());
  const [successAlert, setSuccessAlert] = useState("");

  const [availableCustomPortions, setAvailableCustomPortions] = useState<CustomPortionOption[]>([]);
  const [activeSlots, setActiveSlots] = useState<{ id: string; name: string; startTime: string; endTime: string; cutoffTime: string; cutoffType: string }[]>([]);

  useEffect(() => {
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then((ctx) => {
      if (!ctx) return;
      setOwnerCtx(ctx);
      const activeMessId = ctx.activeMess.id;
      setActiveMessId(activeMessId);

      // Fetch active meal slots for this mess to render menus dynamically
      supabase
        .from("meal_slots")
        .select("id, name, start_time, end_time, cutoff_time, cutoff_type")
        .eq("mess_id", activeMessId)
        .eq("is_active", true)
        .order("start_time", { ascending: true })
        .then(({ data }) => {
          if (data && data.length > 0) {
            setActiveSlots(
              (data as any[]).map((s) => ({
                id: s.id,
                name: s.name,
                startTime: (s.start_time || "12:30").substring(0, 5),
                endTime: (s.end_time || "14:30").substring(0, 5),
                cutoffTime: (s.cutoff_time || (s.name.toLowerCase().includes("dinner") ? "17:30" : "10:30")).substring(0, 5),
                cutoffType: s.cutoff_type || "hours_before",
              }))
            );
          }
        });

      // 1. Fetch live menus
      supabase
        .from("menus")
        .select("date, items, is_special, special_label, special_price, special_price_paise, apply_special_surcharge_to_monthly, has_paneer_special, paneer_price, has_chicken_special, chicken_price, slot_id, enabled_custom_portion_ids, meal_slots(name)")
        .eq("mess_id", activeMessId)
        .then(({ data }) => {
          if (data && data.length > 0) {
            setMenusByDate((prev) => {
              const updated = { ...prev };
              for (const row of (data as any[])) {
                if (!updated[row.date]) updated[row.date] = {};
                const sName = row.meal_slots?.name?.toLowerCase() || "";
                const slotKey = sName.includes("morning") ? "slot-morning" : sName.includes("lunch") ? "slot-lunch" : "slot-dinner";
                const priceStr = row.special_price
                  ? String(row.special_price)
                  : row.special_price_paise
                  ? String(row.special_price_paise / 100)
                  : row.is_special
                  ? "120"
                  : "";

                updated[row.date][slotKey] = {
                  slotId: slotKey,
                  slotName: row.meal_slots?.name || (slotKey === "slot-morning" ? "Morning" : slotKey === "slot-lunch" ? "Lunch" : "Dinner"),
                  timing: slotKey === "slot-morning" ? "07:30 AM - 09:30 AM" : slotKey === "slot-lunch" ? "12:30 PM - 02:30 PM" : "07:30 PM - 09:30 PM",
                  itemsText: Array.isArray(row.items) ? row.items.join(", ") : row.items || "",
                  isSpecial: Boolean(row.is_special || row.has_paneer_special || row.has_chicken_special),
                  specialLabel: row.special_label || "",
                  specialPriceRupees: priceStr,
                  applySpecialSurchargeToMonthly: Boolean(row.apply_special_surcharge_to_monthly),
                  hasPaneerSpecial: Boolean(row.has_paneer_special),
                  paneerPriceRupees: row.paneer_price != null ? String(row.paneer_price) : "100",
                  hasChickenSpecial: Boolean(row.has_chicken_special),
                  chickenPriceRupees: row.chicken_price != null ? String(row.chicken_price) : "120",
                  note: "",
                  isPublished: true,
                  enabledCustomPortionIds: Array.isArray(row.enabled_custom_portion_ids)
                    ? row.enabled_custom_portion_ids
                    : [],
                };
              }
              return updated;
            });
          }
        });

      // 2. Fetch available custom portions
      supabase
        .from("portion_types")
        .select("id, name, price_paise, is_custom, meal_slots(name)")
        .eq("mess_id", activeMessId)
        .eq("is_custom", true)
        .then(({ data }) => {
          if (data && data.length > 0) {
            setAvailableCustomPortions(
              (data as any[]).map((p) => ({
                id: p.id,
                slotName: p.meal_slots?.name?.toLowerCase() === "dinner" ? "Dinner" : "Lunch",
                name: p.name,
                pricePaise: p.price_paise,
              }))
            );
          }
        });
    });
  }, [router]);

  // Menu data per date
  const [menusByDate, setMenusByDate] = useState<Record<string, Record<string, SlotMenu>>>({
    [dateStrip[0].dateStr]: {
      "slot-morning": {
        slotId: "slot-morning",
        slotName: "Morning Breakfast",
        timing: "07:30 AM - 09:30 AM",
        itemsText: "",
        isSpecial: false,
        specialLabel: "",
        specialPriceRupees: "",
        note: "",
        isPublished: false,
        enabledCustomPortionIds: [],
      },
      "slot-lunch": {
        slotId: "slot-lunch",
        slotName: "Lunch",
        timing: "12:30 PM - 02:30 PM",
        itemsText: "",
        isSpecial: false,
        specialLabel: "",
        specialPriceRupees: "",
        note: "",
        isPublished: false,
        enabledCustomPortionIds: [],
      },
      "slot-dinner": {
        slotId: "slot-dinner",
        slotName: "Dinner",
        timing: "07:30 PM - 09:30 PM",
        itemsText: "",
        isSpecial: false,
        specialLabel: "",
        specialPriceRupees: "",
        note: "",
        isPublished: false,
        enabledCustomPortionIds: [],
      },
    },
  });

  const getMenuForSlot = (date: string, slotId: string): SlotMenu => {
    return (
      menusByDate[date]?.[slotId] || {
        slotId,
        slotName:
          slotId === "slot-morning"
            ? "Morning Breakfast"
            : slotId === "slot-lunch"
            ? "Lunch"
            : "Dinner",
        timing:
          slotId === "slot-morning"
            ? "07:30 AM - 09:30 AM"
            : slotId === "slot-lunch"
            ? "12:30 PM - 02:30 PM"
            : "07:30 PM - 09:30 PM",
        itemsText:
          slotId === "slot-morning"
            ? "Poha, Masala Chai, Upma, Sprouts"
            : slotId === "slot-lunch"
            ? "Mix Veg Sabzi, Dal Fry, 3 Phulkas, Steamed Rice, Salad"
            : "Aloo Gobhi Masala, Moong Dal, 3 Rotis, Rice, Kheer",
        isSpecial: false,
        specialLabel: "",
        specialPriceRupees: "",
        note: "",
        isPublished: false,
        enabledCustomPortionIds: [],
      }
    );
  };

  const updateSlotMenu = (date: string, slotId: string, updates: Partial<SlotMenu>) => {
    setMenusByDate((prev) => {
      const currentDay = prev[date] || {};
      const currentSlot = getMenuForSlot(date, slotId);
      return {
        ...prev,
        [date]: {
          ...currentDay,
          [slotId]: {
            ...currentSlot,
            ...updates,
          },
        },
      };
    });
  };

  // Productivity Action: Copy Yesterday's Menu
  const handleCopyYesterday = async () => {
    // 1. Determine target yesterday date relative to selectedDate in Asia/Kolkata
    let yesterdayDateStr = addDaysIST(selectedDate, -1);
    const currentIndex = dateStrip.findIndex((d) => d.dateStr === selectedDate);
    if (currentIndex > 0) {
      yesterdayDateStr = dateStrip[currentIndex - 1].dateStr;
    }

    // Check if we already have yesterday's menu loaded in memory
    let sourceMenu = menusByDate[yesterdayDateStr];
    const hasItemsInMemory =
      sourceMenu &&
      Object.values(sourceMenu).some((slot) => (slot.itemsText || "").trim().length > 0);

    if (!hasItemsInMemory) {
      const targetMessId = ownerCtx?.activeMess?.id || activeMessId;
      if (targetMessId) {
        // Query yesterday's menu or most recent past menu before selectedDate
        const supabase = createClient();
        const { data: pastRows } = await supabase
          .from("menus")
          .select(
            "date, items, is_special, special_label, special_price, special_price_paise, apply_special_surcharge_to_monthly, has_paneer_special, paneer_price, has_chicken_special, chicken_price, slot_id, enabled_custom_portion_ids, meal_slots(name)"
          )
          .eq("mess_id", targetMessId)
          .lt("date", selectedDate)
          .order("date", { ascending: false })
          .limit(10);

        const rows = (pastRows as any[]) || [];
        if (rows.length > 0) {
          const mostRecentDate = rows[0].date;
          const rowsForDate = rows.filter((r) => r.date === mostRecentDate);
          const reconstructed: Record<string, SlotMenu> = {};

          for (const row of rowsForDate) {
            const sName = row.meal_slots?.name?.toLowerCase() || "";
            const slotKey = sName.includes("morning")
              ? "slot-morning"
              : sName.includes("lunch")
              ? "slot-lunch"
              : "slot-dinner";
            const priceStr = row.special_price
              ? String(row.special_price)
              : row.special_price_paise
              ? String(row.special_price_paise / 100)
              : row.is_special
              ? "120"
              : "";

            reconstructed[slotKey] = {
              slotId: slotKey,
              slotName:
                row.meal_slots?.name ||
                (slotKey === "slot-morning"
                  ? "Morning Breakfast"
                  : slotKey === "slot-lunch"
                  ? "Lunch"
                  : "Dinner"),
              timing:
                slotKey === "slot-morning"
                  ? "07:30 AM - 09:30 AM"
                  : slotKey === "slot-lunch"
                  ? "12:30 PM - 02:30 PM"
                  : "07:30 PM - 09:30 PM",
              itemsText: Array.isArray(row.items) ? row.items.join(", ") : row.items || "",
              isSpecial: Boolean(
                row.is_special || row.has_paneer_special || row.has_chicken_special
              ),
              specialLabel: row.special_label || "",
              specialPriceRupees: priceStr,
              applySpecialSurchargeToMonthly: Boolean(
                row.apply_special_surcharge_to_monthly
              ),
              hasPaneerSpecial: Boolean(row.has_paneer_special),
              paneerPriceRupees:
                row.paneer_price != null ? String(row.paneer_price) : "100",
              hasChickenSpecial: Boolean(row.has_chicken_special),
              chickenPriceRupees:
                row.chicken_price != null ? String(row.chicken_price) : "120",
              note: "",
              isPublished: false,
              enabledCustomPortionIds: Array.isArray(row.enabled_custom_portion_ids)
                ? row.enabled_custom_portion_ids
                : [],
            };
          }

          sourceMenu = reconstructed;
          yesterdayDateStr = mostRecentDate;
        }
      }
    }

    if (
      sourceMenu &&
      Object.values(sourceMenu).some((s) => (s.itemsText || "").trim().length > 0)
    ) {
      setMenusByDate((prev) => {
        const currentDay = prev[selectedDate] || {};
        const updatedDay: Record<string, SlotMenu> = { ...currentDay };

        for (const slotKey of ["slot-morning", "slot-lunch", "slot-dinner"]) {
          const src = sourceMenu[slotKey];
          const curr = getMenuForSlot(selectedDate, slotKey);
          if (src && (src.itemsText || "").trim()) {
            updatedDay[slotKey] = {
              ...curr,
              itemsText: src.itemsText,
              isSpecial: src.isSpecial,
              specialLabel: src.specialLabel || "",
              specialPriceRupees: src.specialPriceRupees || "",
              hasPaneerSpecial: src.hasPaneerSpecial || false,
              paneerPriceRupees: src.paneerPriceRupees || "100",
              hasChickenSpecial: src.hasChickenSpecial || false,
              chickenPriceRupees: src.chickenPriceRupees || "120",
              applySpecialSurchargeToMonthly: src.applySpecialSurchargeToMonthly || false,
            };
          }
        }
        return {
          ...prev,
          [selectedDate]: updatedDay,
        };
      });

      const formattedDate = new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata",
      }).format(new Date(yesterdayDateStr + "T12:00:00+05:30"));

      setSuccessAlert(`Copied menu from ${formattedDate}! Review and click 'Publish Menu'.`);
    } else {
      // If no past menu exists in DB, provide helpful standard items
      setMenusByDate((prev) => {
        const currentDay = prev[selectedDate] || {};
        return {
          ...prev,
          [selectedDate]: {
            ...currentDay,
            "slot-morning": {
              ...getMenuForSlot(selectedDate, "slot-morning"),
              itemsText: "Poha, Upma, Chai",
            },
            "slot-lunch": {
              ...getMenuForSlot(selectedDate, "slot-lunch"),
              itemsText: "Dal Tadka, Mix Veg Bhaji, Jeera Rice, Chapati (3)",
            },
            "slot-dinner": {
              ...getMenuForSlot(selectedDate, "slot-dinner"),
              itemsText: "Paneer Masala / Egg Curry, Dal Fry, Steamed Rice, Roti (3)",
            },
          },
        };
      });
      setSuccessAlert("No past menu found in history. Filled standard thali dishes for you to edit!");
    }
    setTimeout(() => setSuccessAlert(""), 4000);
  };

  // Productivity Action: Save Week as Template
  const handleSaveWeekTemplate = () => {
    localStorage.setItem("messkhata_saved_week_template", JSON.stringify(menusByDate));
    setSuccessAlert("Saved 7-day weekly menu as reusable template!");
    setTimeout(() => setSuccessAlert(""), 3500);
  };

  // Productivity Action: Apply Template
  const handleApplyTemplate = () => {
    const template = localStorage.getItem("messkhata_saved_week_template");
    if (template) {
      setMenusByDate(JSON.parse(template));
      setSuccessAlert("Applied saved weekly menu template successfully!");
    } else {
      setSuccessAlert("No saved template found. Try 'Save Week as Template' first.");
    }
    setTimeout(() => setSuccessAlert(""), 3500);
  };

  // Productivity Action: Publish Menu
  const [isPublishing, setIsPublishing] = useState(false);
  const handlePublishMenu = async () => {
    const morningItems = (currentMorning.itemsText || "").split(",").map((s) => s.trim()).filter(Boolean);
    const lunchItems = (currentLunch.itemsText || "").split(",").map((s) => s.trim()).filter(Boolean);
    const dinnerItems = (currentDinner.itemsText || "").split(",").map((s) => s.trim()).filter(Boolean);

    if (morningItems.length === 0 && lunchItems.length === 0 && dinnerItems.length === 0) {
      setSuccessAlert("Please enter at least one dish in your daily menu before publishing.");
      setTimeout(() => setSuccessAlert(""), 4000);
      return;
    }

    setIsPublishing(true);
    // Persist to Supabase
    try {
      const targetMessId = ownerCtx?.activeMess.id || activeMessId;
      if (!targetMessId) {
        setIsPublishing(false);
        return;
      }

      const slotsPayload: any[] = [];
      if (isMorningVisible) {
        slotsPayload.push({
          slotName: morningSlot?.name || "Morning",
          items: morningItems.length > 0 ? morningItems : ["Poha", "Masala Chai"],
          isSpecial: currentMorning.isSpecial,
          specialLabel: currentMorning.specialLabel || undefined,
          specialPriceRupees: currentMorning.specialPriceRupees || (currentMorning.isSpecial ? "120" : undefined),
          applySpecialSurchargeToMonthly: currentMorning.applySpecialSurchargeToMonthly,
          isPublished: true,
          enabledCustomPortionIds: currentMorning.enabledCustomPortionIds || [],
        });
      }
      if (isLunchVisible) {
        const isSpecialActive = Boolean(currentLunch.hasPaneerSpecial || currentLunch.hasChickenSpecial || currentLunch.isSpecial);
        slotsPayload.push({
          slotName: lunchSlot?.name || "Lunch",
          items: lunchItems.length > 0 ? lunchItems : ["Paneer Bhurji", "Dal Tadka", "3 Rotis", "Rice"],
          isSpecial: isSpecialActive,
          specialLabel: currentLunch.specialLabel || undefined,
          specialPriceRupees: currentLunch.specialPriceRupees || (isSpecialActive ? "120" : undefined),
          applySpecialSurchargeToMonthly: currentLunch.applySpecialSurchargeToMonthly,
          hasPaneerSpecial: Boolean(currentLunch.hasPaneerSpecial),
          paneerPriceRupees: currentLunch.paneerPriceRupees || "100",
          hasChickenSpecial: Boolean(currentLunch.hasChickenSpecial),
          chickenPriceRupees: currentLunch.chickenPriceRupees || "120",
          isPublished: true,
          enabledCustomPortionIds: currentLunch.enabledCustomPortionIds || [],
        });
      }
      if (isDinnerVisible) {
        const isSpecialActive = Boolean(currentDinner.hasPaneerSpecial || currentDinner.hasChickenSpecial || currentDinner.isSpecial);
        slotsPayload.push({
          slotName: dinnerSlot?.name || "Dinner",
          items: dinnerItems.length > 0 ? dinnerItems : ["Chicken Curry", "Dal Makhani", "3 Rotis", "Rice"],
          isSpecial: isSpecialActive,
          specialLabel: currentDinner.specialLabel || undefined,
          specialPriceRupees: currentDinner.specialPriceRupees || (isSpecialActive ? "120" : undefined),
          applySpecialSurchargeToMonthly: currentDinner.applySpecialSurchargeToMonthly,
          hasPaneerSpecial: Boolean(currentDinner.hasPaneerSpecial),
          paneerPriceRupees: currentDinner.paneerPriceRupees || "100",
          hasChickenSpecial: Boolean(currentDinner.hasChickenSpecial),
          chickenPriceRupees: currentDinner.chickenPriceRupees || "120",
          isPublished: true,
          enabledCustomPortionIds: currentDinner.enabledCustomPortionIds || [],
        });
      }

      const res = await saveDailyMenuAction({
        messId: targetMessId,
        date: selectedDate,
        slots: slotsPayload,
      });

      if (res.success) {
        if (isMorningVisible) updateSlotMenu(selectedDate, "slot-morning", { isPublished: true });
        if (isLunchVisible) updateSlotMenu(selectedDate, "slot-lunch", { isPublished: true });
        if (isDinnerVisible) updateSlotMenu(selectedDate, "slot-dinner", { isPublished: true });
        setSuccessAlert("Menu published! Live in student app and WhatsApp notification sent to diners.");
        setTimeout(() => setSuccessAlert(""), 4500);
      } else {
        setSuccessAlert(res.message || "Failed to publish menu.");
      }
    } catch (err) {
      console.warn("Menu publish notice:", err);
      setSuccessAlert("Failed to publish menu.");
    } finally {
      setIsPublishing(false);
    }
  };

  const hasActiveSlots = activeSlots.length > 0;
  const morningSlot = activeSlots.find(
    (s) => s.name.toLowerCase().includes("morning") || s.name.toLowerCase().includes("breakfast")
  );
  const lunchSlot = activeSlots.find((s) => s.name.toLowerCase().includes("lunch"));
  const dinnerSlot = activeSlots.find((s) => s.name.toLowerCase().includes("dinner"));

  const isMorningVisible = hasActiveSlots ? Boolean(morningSlot) : true;
  const isLunchVisible = hasActiveSlots ? Boolean(lunchSlot) : true;
  const isDinnerVisible = hasActiveSlots ? Boolean(dinnerSlot) : true;

  const currentMorning = getMenuForSlot(selectedDate, "slot-morning");
  const currentLunch = getMenuForSlot(selectedDate, "slot-lunch");
  const currentDinner = getMenuForSlot(selectedDate, "slot-dinner");

  const lunchCustomOptions = availableCustomPortions.filter((p) => p.slotName === "Lunch");
  const dinnerCustomOptions = availableCustomPortions.filter((p) => p.slotName === "Dinner");

  return (
    <AppShell
      role="owner"
      activeTab="menu"
      messName={ownerCtx?.activeMess.name}
      messCode={ownerCtx?.activeMess.joinCode}
      userName={ownerCtx?.profile.fullName}
    >
      <div className="space-y-5 pb-24 max-w-5xl mx-auto w-full">
        {successAlert && (
          <Alert variant="success" onDismiss={() => setSuccessAlert("")}>
            {successAlert}
          </Alert>
        )}

        {/* Page Title & Fast Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              {t("navMenu")}
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
              Plan daily dishes, special chicken or paneer meals, and broadcast to student apps.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handlePublishMenu}
              disabled={isPublishing}
              isLoading={isPublishing}
              leftIcon={<Send className="w-3.5 h-3.5" />}
              className="text-xs font-bold whitespace-nowrap min-h-[44px] px-3.5 select-none"
            >
              {isPublishing ? "Publishing..." : "Publish Menu"}
            </Button>
          </div>
        </div>

        {/* Productivity Tools Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopyYesterday}
            leftIcon={<Copy className="w-3.5 h-3.5" />}
            className="min-h-[44px] select-none"
          >
            Copy Yesterday
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSaveWeekTemplate}
            leftIcon={<Save className="w-3.5 h-3.5" />}
            className="min-h-[44px] select-none"
          >
            Save Template
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleApplyTemplate}
            leftIcon={<Layers className="w-3.5 h-3.5" />}
            className="min-h-[44px] select-none"
          >
            Apply Template
          </Button>
        </div>

        {/* Horizontal 7-Day Date Pill Strip */}
        <div className="overflow-x-auto pb-2 scrollbar-none">
          <div className="flex items-center gap-2 min-w-max">
            {dateStrip.map((day) => {
              const isSelected = selectedDate === day.dateStr;
              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(day.dateStr)}
                  className={cn(
                    "px-4 py-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center min-w-[72px] touch-target",
                    isSelected
                      ? "bg-[#0F5132] text-white border-[#0F5132] shadow-sm ring-2 ring-[#0F5132]/30"
                      : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F9FAFB]"
                  )}
                >
                  <span
                    className={cn(
                      "text-[11px] font-bold uppercase",
                      isSelected ? "text-[#A7F3D0]" : "text-[#667085]"
                    )}
                  >
                    {day.isToday ? (language === "hi" ? "आज" : language === "mr" ? "आज" : "Today") : day.dayName}
                  </span>
                  <span className="text-lg font-black font-numeric leading-tight mt-0.5">
                    {day.dayNum}
                  </span>
                  <span
                    className={cn(
                      "text-[10px]",
                      isSelected ? "text-white/80" : "text-[#667085]"
                    )}
                  >
                    {day.monthName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Slot Menu Cards */}
        <div className="grid grid-cols-1 gap-6">
          {/* MORNING BREAKFAST CARD */}
          {isMorningVisible && (
            <Card elevated className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                    <UtensilsCrossed className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#101828]">Morning Breakfast Menu</h3>
                    <p className="text-xs text-[#667085] font-numeric">
                      Serving: {formatTime12h(morningSlot?.startTime || "07:30")} – {formatTime12h(morningSlot?.endTime || "09:30")} • Cutoff: {formatTime12h(morningSlot?.cutoffTime || "06:00")} IST
                    </p>
                  </div>
                </div>

                <Badge
                  variant={currentMorning.isPublished ? "emerald" : "neutral"}
                  size="sm"
                >
                  {currentMorning.isPublished ? "Published" : "Draft"}
                </Badge>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                    Breakfast Items (Comma-separated)
                  </label>
                  <textarea
                    rows={2}
                    value={currentMorning.itemsText}
                    onChange={(e) =>
                      updateSlotMenu(selectedDate, "slot-morning", {
                        itemsText: e.target.value,
                      })
                    }
                    placeholder="e.g. Poha, Sev, Masala Chai, Boiled Sprouts, Banana"
                    className="w-full rounded-lg border border-[#D0D5DD] p-3 text-sm text-[#101828] focus:border-[#0F5132] focus:ring-2 focus:ring-[#ECFDF3] focus:outline-none"
                  />
                </div>
              </div>
            </Card>
          )}

          {/* LUNCH CARD */}
          {isLunchVisible && (
            <Card elevated className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                    <UtensilsCrossed className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#101828]">Lunch Menu</h3>
                    <p className="text-xs text-[#667085] font-numeric">
                      Serving: {formatTime12h(lunchSlot?.startTime || "12:30")} – {formatTime12h(lunchSlot?.endTime || "14:30")} • Cutoff: {formatTime12h(lunchSlot?.cutoffTime || "10:30")} IST
                    </p>
                  </div>
                </div>

              <Badge
                variant={currentLunch.isPublished ? "emerald" : "neutral"}
                size="sm"
              >
                {currentLunch.isPublished ? "Published" : "Draft"}
              </Badge>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                  Lunch Dishes (Comma-separated items)
                </label>
                <textarea
                  rows={2}
                  value={currentLunch.itemsText}
                  onChange={(e) =>
                    updateSlotMenu(selectedDate, "slot-lunch", {
                      itemsText: e.target.value,
                    })
                  }
                  placeholder="e.g. Paneer Bhurji, Dal Tadka, 3 Butter Rotis, Steamed Rice"
                  className="w-full rounded-lg border border-[#D0D5DD] p-3 text-sm text-[#101828] focus:border-[#0F5132] focus:ring-2 focus:ring-[#ECFDF3] focus:outline-none"
                />
              </div>

              {/* Dual Special Meal Section: Paneer & Chicken for Lunch */}
              <div className="p-3.5 rounded-xl border bg-[#F9FAFB] border-[#E4E7EC] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#101828] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                    {language === "hi"
                      ? "विशेष व्यंजन (पनीर व चिकन)"
                      : language === "mr"
                      ? "विशेष मेजवानी (पनीर व चिकन)"
                      : "Special Feast Dishes (Paneer & Chicken)"}
                  </span>
                  <span className="text-[11px] text-[#B45309] font-semibold">
                    {language === "hi" ? "दावत / अतिरिक्त व्यंजन" : language === "mr" ? "मेजवानी / जादा पदार्थ" : "Optional Add-ons"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Paneer Special Toggle */}
                  <div
                    className={cn(
                      "p-3 rounded-lg border transition-all space-y-2",
                      currentLunch.hasPaneerSpecial
                        ? "bg-[#ECFDF3] border-[#0F5132]"
                        : "bg-white border-[#E4E7EC]"
                    )}
                  >
                    <label className="flex items-center justify-between cursor-pointer select-none">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(currentLunch.hasPaneerSpecial)}
                          onChange={(e) =>
                            updateSlotMenu(selectedDate, "slot-lunch", {
                              hasPaneerSpecial: e.target.checked,
                              isSpecial: e.target.checked || Boolean(currentLunch.hasChickenSpecial),
                            })
                          }
                          className="w-4 h-4 rounded text-[#0F5132] focus:ring-[#0F5132]"
                        />
                        <span className="text-xs font-bold text-[#101828]">
                          {t("paneerSpecial") || "Paneer Special"}
                        </span>
                      </div>
                      <Badge variant={currentLunch.hasPaneerSpecial ? "emerald" : "neutral"} size="sm">
                        ₹{currentLunch.paneerPriceRupees || "100"}
                      </Badge>
                    </label>

                    {currentLunch.hasPaneerSpecial && (
                      <div className="pt-1">
                        <Input
                          label={t("specialMealPriceLabel") || "Price (₹)"}
                          placeholder="100"
                          value={currentLunch.paneerPriceRupees || "100"}
                          onChange={(e) =>
                            updateSlotMenu(selectedDate, "slot-lunch", {
                              paneerPriceRupees: e.target.value,
                            })
                          }
                          leftIcon={<span className="font-bold text-xs">₹</span>}
                          isMono
                        />
                      </div>
                    )}
                  </div>

                  {/* Chicken Special Toggle */}
                  <div
                    className={cn(
                      "p-3 rounded-lg border transition-all space-y-2",
                      currentLunch.hasChickenSpecial
                        ? "bg-[#FEF3C7]/60 border-[#FDE68A]"
                        : "bg-white border-[#E4E7EC]"
                    )}
                  >
                    <label className="flex items-center justify-between cursor-pointer select-none">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(currentLunch.hasChickenSpecial)}
                          onChange={(e) =>
                            updateSlotMenu(selectedDate, "slot-lunch", {
                              hasChickenSpecial: e.target.checked,
                              isSpecial: e.target.checked || Boolean(currentLunch.hasPaneerSpecial),
                            })
                          }
                          className="w-4 h-4 rounded text-[#B45309] focus:ring-[#B45309]"
                        />
                        <span className="text-xs font-bold text-[#101828]">
                          {t("chickenSpecial") || "Chicken Special"}
                        </span>
                      </div>
                      <Badge variant={currentLunch.hasChickenSpecial ? "amber" : "neutral"} size="sm">
                        ₹{currentLunch.chickenPriceRupees || "120"}
                      </Badge>
                    </label>

                    {currentLunch.hasChickenSpecial && (
                      <div className="pt-1">
                        <Input
                          label={t("specialMealPriceLabel") || "Price (₹)"}
                          placeholder="120"
                          value={currentLunch.chickenPriceRupees || "120"}
                          onChange={(e) =>
                            updateSlotMenu(selectedDate, "slot-lunch", {
                              chickenPriceRupees: e.target.value,
                            })
                          }
                          leftIcon={<span className="font-bold text-xs">₹</span>}
                          isMono
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Monthly Plan Surcharge Setting if either special active */}
                {(currentLunch.hasPaneerSpecial || currentLunch.hasChickenSpecial) && (
                  <div className="p-3 bg-white rounded-lg border border-amber-200 space-y-1.5 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        {t("monthlyPlanMembersHeading") || "Monthly Plan Members"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <label
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-lg border cursor-pointer select-none transition-colors",
                          !currentLunch.applySpecialSurchargeToMonthly
                            ? "border-[#0F5132] bg-[#ECFDF3] text-[#0F5132] font-semibold"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        <input
                          type="radio"
                          name={`surcharge-lunch-${selectedDate}`}
                          checked={!currentLunch.applySpecialSurchargeToMonthly}
                          onChange={() =>
                            updateSlotMenu(selectedDate, "slot-lunch", {
                              applySpecialSurchargeToMonthly: false,
                            })
                          }
                          className="w-3.5 h-3.5 text-[#0F5132]"
                        />
                        <span>{t("monthlyPlanIncludedOption") || "Included (₹0 extra)"}</span>
                      </label>

                      <label
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-lg border cursor-pointer select-none transition-colors",
                          currentLunch.applySpecialSurchargeToMonthly
                            ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        <input
                          type="radio"
                          name={`surcharge-lunch-${selectedDate}`}
                          checked={Boolean(currentLunch.applySpecialSurchargeToMonthly)}
                          onChange={() =>
                            updateSlotMenu(selectedDate, "slot-lunch", {
                              applySpecialSurchargeToMonthly: true,
                            })
                          }
                          className="w-3.5 h-3.5 text-amber-600"
                        />
                        <span>
                          {language === "hi"
                            ? "अतिरिक्त शुल्क जोड़ें (+₹20 / +₹40)"
                            : language === "mr"
                            ? "जादा शुल्क आकारा (+₹20 / +₹40)"
                            : "Charge Difference (+₹20 / +₹40)"}
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Meal & Special Thali Toggles */}
              {lunchCustomOptions.length > 0 && (
                <div className="p-3.5 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#101828]">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-[#0F5132]" />
                      <span>Custom Meal &amp; Special Thalis (Lunch)</span>
                    </div>
                    <Badge variant="emerald" size="sm">
                      {(currentLunch.enabledCustomPortionIds || []).length} Active Today
                    </Badge>
                  </div>
                  <p className="text-[11px] text-[#667085]">
                    Toggle ON to offer in the student&apos;s &quot;More Options&quot; dropdown for {selectedDate}.
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {lunchCustomOptions.map((opt) => {
                      const isEnabled = (currentLunch.enabledCustomPortionIds || []).includes(opt.id);
                      return (
                        <label
                          key={opt.id}
                          className={cn(
                            "flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors text-xs select-none",
                            isEnabled
                              ? "border-[#0F5132] bg-[#ECFDF3] text-[#0F5132] font-semibold ring-1 ring-[#0F5132]"
                              : "border-[#E4E7EC] bg-white text-[#344054] hover:bg-[#F9FAFB]"
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={isEnabled}
                              onChange={() => {
                                const currentIds = currentLunch.enabledCustomPortionIds || [];
                                const nextIds = isEnabled
                                  ? currentIds.filter((id) => id !== opt.id)
                                  : [...currentIds, opt.id];
                                updateSlotMenu(selectedDate, "slot-lunch", {
                                  enabledCustomPortionIds: nextIds,
                                });
                              }}
                              className="w-4 h-4 rounded text-[#0F5132] focus:ring-[#0F5132]"
                            />
                            <span>Serve {opt.name} on this day</span>
                          </div>
                          <span className="font-numeric font-bold">{formatPaise(opt.pricePaise)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* DINNER CARD */}
        {isDinnerVisible && (
          <Card elevated className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                  <ChefHat className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#101828]">Dinner Menu</h3>
                  <p className="text-xs text-[#667085] font-numeric">
                    Serving: {formatTime12h(dinnerSlot?.startTime || "19:30")} – {formatTime12h(dinnerSlot?.endTime || "21:30")} • Cutoff: {formatTime12h(dinnerSlot?.cutoffTime || "17:30")} IST
                  </p>
                </div>
              </div>

              <Badge
                variant={currentDinner.isPublished ? "emerald" : "neutral"}
                size="sm"
              >
                {currentDinner.isPublished ? "Published" : "Draft"}
              </Badge>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                  Dinner Dishes (Comma-separated items)
                </label>
                <textarea
                  rows={2}
                  value={currentDinner.itemsText}
                  onChange={(e) =>
                    updateSlotMenu(selectedDate, "slot-dinner", {
                      itemsText: e.target.value,
                    })
                  }
                  placeholder="e.g. Shahi Paneer, Dal Fry, 3 Phulkas, Jeera Rice, Gulab Jamun"
                  className="w-full rounded-lg border border-[#D0D5DD] p-3 text-sm text-[#101828] focus:border-[#0F5132] focus:ring-2 focus:ring-[#ECFDF3] focus:outline-none"
                />
              </div>

              {/* Dual Special Meal Section: Paneer & Chicken for Dinner */}
              <div className="p-3.5 rounded-xl border bg-[#F9FAFB] border-[#E4E7EC] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#101828] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                    {language === "hi"
                      ? "विशेष व्यंजन (पनीर व चिकन)"
                      : language === "mr"
                      ? "विशेष मेजवानी (पनीर व चिकन)"
                      : "Special Feast Dishes (Paneer & Chicken)"}
                  </span>
                  <span className="text-[11px] text-[#B45309] font-semibold">
                    {language === "hi" ? "दावत / अतिरिक्त व्यंजन" : language === "mr" ? "मेजवानी / जादा पदार्थ" : "Optional Add-ons"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Paneer Special Toggle */}
                  <div
                    className={cn(
                      "p-3 rounded-lg border transition-all space-y-2",
                      currentDinner.hasPaneerSpecial
                        ? "bg-[#ECFDF3] border-[#0F5132]"
                        : "bg-white border-[#E4E7EC]"
                    )}
                  >
                    <label className="flex items-center justify-between cursor-pointer select-none">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(currentDinner.hasPaneerSpecial)}
                          onChange={(e) =>
                            updateSlotMenu(selectedDate, "slot-dinner", {
                              hasPaneerSpecial: e.target.checked,
                              isSpecial: e.target.checked || Boolean(currentDinner.hasChickenSpecial),
                            })
                          }
                          className="w-4 h-4 rounded text-[#0F5132] focus:ring-[#0F5132]"
                        />
                        <span className="text-xs font-bold text-[#101828]">
                          {t("paneerSpecial") || "Paneer Special"}
                        </span>
                      </div>
                      <Badge variant={currentDinner.hasPaneerSpecial ? "emerald" : "neutral"} size="sm">
                        ₹{currentDinner.paneerPriceRupees || "100"}
                      </Badge>
                    </label>

                    {currentDinner.hasPaneerSpecial && (
                      <div className="pt-1">
                        <Input
                          label={t("specialMealPriceLabel") || "Price (₹)"}
                          placeholder="100"
                          value={currentDinner.paneerPriceRupees || "100"}
                          onChange={(e) =>
                            updateSlotMenu(selectedDate, "slot-dinner", {
                              paneerPriceRupees: e.target.value,
                            })
                          }
                          leftIcon={<span className="font-bold text-xs">₹</span>}
                          isMono
                        />
                      </div>
                    )}
                  </div>

                  {/* Chicken Special Toggle */}
                  <div
                    className={cn(
                      "p-3 rounded-lg border transition-all space-y-2",
                      currentDinner.hasChickenSpecial
                        ? "bg-[#FEF3C7]/60 border-[#FDE68A]"
                        : "bg-white border-[#E4E7EC]"
                    )}
                  >
                    <label className="flex items-center justify-between cursor-pointer select-none">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(currentDinner.hasChickenSpecial)}
                          onChange={(e) =>
                            updateSlotMenu(selectedDate, "slot-dinner", {
                              hasChickenSpecial: e.target.checked,
                              isSpecial: e.target.checked || Boolean(currentDinner.hasPaneerSpecial),
                            })
                          }
                          className="w-4 h-4 rounded text-[#B45309] focus:ring-[#B45309]"
                        />
                        <span className="text-xs font-bold text-[#101828]">
                          {t("chickenSpecial") || "Chicken Special"}
                        </span>
                      </div>
                      <Badge variant={currentDinner.hasChickenSpecial ? "amber" : "neutral"} size="sm">
                        ₹{currentDinner.chickenPriceRupees || "120"}
                      </Badge>
                    </label>

                    {currentDinner.hasChickenSpecial && (
                      <div className="pt-1">
                        <Input
                          label={t("specialMealPriceLabel") || "Price (₹)"}
                          placeholder="120"
                          value={currentDinner.chickenPriceRupees || "120"}
                          onChange={(e) =>
                            updateSlotMenu(selectedDate, "slot-dinner", {
                              chickenPriceRupees: e.target.value,
                            })
                          }
                          leftIcon={<span className="font-bold text-xs">₹</span>}
                          isMono
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Monthly Plan Surcharge Setting if either special active */}
                {(currentDinner.hasPaneerSpecial || currentDinner.hasChickenSpecial) && (
                  <div className="p-3 bg-white rounded-lg border border-amber-200 space-y-1.5 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        {t("monthlyPlanMembersHeading") || "Monthly Plan Members"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <label
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-lg border cursor-pointer select-none transition-colors",
                          !currentDinner.applySpecialSurchargeToMonthly
                            ? "border-[#0F5132] bg-[#ECFDF3] text-[#0F5132] font-semibold"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        <input
                          type="radio"
                          name={`surcharge-dinner-${selectedDate}`}
                          checked={!currentDinner.applySpecialSurchargeToMonthly}
                          onChange={() =>
                            updateSlotMenu(selectedDate, "slot-dinner", {
                              applySpecialSurchargeToMonthly: false,
                            })
                          }
                          className="w-3.5 h-3.5 text-[#0F5132]"
                        />
                        <span>{t("monthlyPlanIncludedOption") || "Included (₹0 extra)"}</span>
                      </label>

                      <label
                        className={cn(
                          "flex items-center gap-2 p-2 rounded-lg border cursor-pointer select-none transition-colors",
                          currentDinner.applySpecialSurchargeToMonthly
                            ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        <input
                          type="radio"
                          name={`surcharge-dinner-${selectedDate}`}
                          checked={Boolean(currentDinner.applySpecialSurchargeToMonthly)}
                          onChange={() =>
                            updateSlotMenu(selectedDate, "slot-dinner", {
                              applySpecialSurchargeToMonthly: true,
                            })
                          }
                          className="w-3.5 h-3.5 text-amber-600"
                        />
                        <span>
                          {language === "hi"
                            ? "अतिरिक्त शुल्क जोड़ें (+₹20 / +₹40)"
                            : language === "mr"
                            ? "जादा शुल्क आकारा (+₹20 / +₹40)"
                            : "Charge Difference (+₹20 / +₹40)"}
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Meal & Special Thali Toggles */}
              {dinnerCustomOptions.length > 0 && (
                <div className="p-3.5 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#101828]">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-[#0F5132]" />
                      <span>Custom Meal &amp; Special Thalis (Dinner)</span>
                    </div>
                    <Badge variant="emerald" size="sm">
                      {(currentDinner.enabledCustomPortionIds || []).length} Active Today
                    </Badge>
                  </div>
                  <p className="text-[11px] text-[#667085]">
                    Toggle ON to offer in the student&apos;s &quot;More Options&quot; dropdown for {selectedDate}.
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {dinnerCustomOptions.map((opt) => {
                      const isEnabled = (currentDinner.enabledCustomPortionIds || []).includes(opt.id);
                      return (
                        <label
                          key={opt.id}
                          className={cn(
                            "flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors text-xs select-none",
                            isEnabled
                              ? "border-[#0F5132] bg-[#ECFDF3] text-[#0F5132] font-semibold ring-1 ring-[#0F5132]"
                              : "border-[#E4E7EC] bg-white text-[#344054] hover:bg-[#F9FAFB]"
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={isEnabled}
                              onChange={() => {
                                const currentIds = currentDinner.enabledCustomPortionIds || [];
                                const nextIds = isEnabled
                                  ? currentIds.filter((id) => id !== opt.id)
                                  : [...currentIds, opt.id];
                                updateSlotMenu(selectedDate, "slot-dinner", {
                                  enabledCustomPortionIds: nextIds,
                                });
                              }}
                              className="w-4 h-4 rounded text-[#0F5132] focus:ring-[#0F5132]"
                            />
                            <span>Serve {opt.name} on this day</span>
                          </div>
                          <span className="font-numeric font-bold">{formatPaise(opt.pricePaise)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>
      </div>
    </AppShell>
  );
}

export default function OwnerMenuManagerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] p-8 text-center text-xs text-[#667085]">
          Loading menu...
        </div>
      }
    >
      <OwnerMenuContent />
    </Suspense>
  );
}
