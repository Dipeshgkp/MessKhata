"use client";

import React, { useState, useEffect } from "react";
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
import { formatTimeRange12h } from "@/lib/utils/timeFormat";
import { getActiveOwnerMessId } from "@/lib/domain/ownerHelper";
import { saveDailyMenuAction } from "@/app/actions/ownerActions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";

interface SlotMenu {
  slotId: string;
  slotName: string;
  timing: string;
  itemsText: string;
  isSpecial: boolean;
  specialLabel: string;
  specialPriceRupees: string;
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

// 7-day strip generator starting from current date
const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function generateSevenDays() {
  const list = [];
  const today = new Date("2026-11-26T00:00:00Z");
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dateStr = d.toISOString().split("T")[0];
    list.push({
      dateStr,
      dayName: DAYS_OF_WEEK[d.getDay()],
      dayNum: d.getDate(),
      monthName: MONTHS[d.getMonth()],
      isToday: i === 0,
    });
  }
  return list;
}

export default function OwnerMenuManagerPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [ownerCtx, setOwnerCtx] = useState<OwnerAuthContext | null>(null);
  const [activeMessId, setActiveMessId] = useState("");
  const dateStrip = generateSevenDays();
  const [selectedDate, setSelectedDate] = useState(dateStrip[0].dateStr);
  const [successAlert, setSuccessAlert] = useState("");

  const [availableCustomPortions, setAvailableCustomPortions] = useState<CustomPortionOption[]>([]);

  useEffect(() => {
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then((ctx) => {
      if (!ctx) return;
      setOwnerCtx(ctx);
      const activeMessId = ctx.activeMess.id;
      setActiveMessId(activeMessId);

      // 1. Fetch live menus
      supabase
        .from("menus")
        .select("date, items, is_special, special_label, slot_id, enabled_custom_portion_ids, meal_slots(name)")
        .eq("mess_id", activeMessId)
        .then(({ data }) => {
          if (data && data.length > 0) {
            setMenusByDate((prev) => {
              const updated = { ...prev };
              for (const row of (data as any[])) {
                if (!updated[row.date]) updated[row.date] = {};
                const slotKey = row.meal_slots?.name === "Lunch" ? "slot-lunch" : "slot-dinner";
                updated[row.date][slotKey] = {
                  slotId: slotKey,
                  slotName: row.meal_slots?.name || "Dinner",
                  timing: slotKey === "slot-lunch" ? "12:30 PM - 02:30 PM" : "07:30 PM - 09:30 PM",
                  itemsText: Array.isArray(row.items) ? row.items.join(", ") : row.items || "",
                  isSpecial: Boolean(row.is_special),
                  specialLabel: row.special_label || "",
                  specialPriceRupees: row.is_special ? "120" : "",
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
  const handleCopyYesterday = () => {
    const currentIndex = dateStrip.findIndex((d) => d.dateStr === selectedDate);
    if (currentIndex <= 0) {
      setSuccessAlert("No previous day available in the 7-day strip to copy.");
      setTimeout(() => setSuccessAlert(""), 3000);
      return;
    }
    const yesterdayDate = dateStrip[currentIndex - 1].dateStr;
    const yesterdayMenu = menusByDate[yesterdayDate];
    if (yesterdayMenu) {
      setMenusByDate((prev) => ({
        ...prev,
        [selectedDate]: { ...yesterdayMenu },
      }));
      setSuccessAlert(`Copied menu from yesterday (${yesterdayDate})!`);
    } else {
      setSuccessAlert("Yesterday had default dishes. Copied to today.");
    }
    setTimeout(() => setSuccessAlert(""), 3500);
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

      const res = await saveDailyMenuAction({
        messId: targetMessId,
        date: selectedDate,
        slots: [
          {
            slotName: "Morning",
            items: morningItems.length > 0 ? morningItems : ["Poha", "Masala Chai"],
            isSpecial: currentMorning.isSpecial,
            specialLabel: currentMorning.specialLabel || undefined,
            isPublished: true,
            enabledCustomPortionIds: currentMorning.enabledCustomPortionIds || [],
          },
          {
            slotName: "Lunch",
            items: lunchItems.length > 0 ? lunchItems : ["Paneer Bhurji", "Dal Tadka", "3 Rotis", "Rice"],
            isSpecial: currentLunch.isSpecial,
            specialLabel: currentLunch.specialLabel || undefined,
            isPublished: true,
            enabledCustomPortionIds: currentLunch.enabledCustomPortionIds || [],
          },
          {
            slotName: "Dinner",
            items: dinnerItems.length > 0 ? dinnerItems : ["Chicken Curry", "Dal Makhani", "3 Rotis", "Rice"],
            isSpecial: currentDinner.isSpecial,
            specialLabel: currentDinner.specialLabel || undefined,
            isPublished: true,
            enabledCustomPortionIds: currentDinner.enabledCustomPortionIds || [],
          },
        ],
      });

      if (res.success) {
        updateSlotMenu(selectedDate, "slot-morning", { isPublished: true });
        updateSlotMenu(selectedDate, "slot-lunch", { isPublished: true });
        updateSlotMenu(selectedDate, "slot-dinner", { isPublished: true });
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
                    {day.isToday ? "Today" : day.dayName}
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
          <Card elevated className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                  <UtensilsCrossed className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#101828]">Morning Breakfast Menu</h3>
                  <p className="text-xs text-[#667085] font-numeric">
                    Serving: 7:30 AM – 9:30 AM • Cutoff: 6:00 AM IST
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

          {/* LUNCH CARD */}
          <Card elevated className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                  <UtensilsCrossed className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#101828]">Lunch Menu</h3>
                  <p className="text-xs text-[#667085] font-numeric">
                    Serving: 12:30 PM – 2:30 PM • Cutoff: 10:30 AM IST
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

              {/* Special Meal Toggle for Lunch */}
              <div
                className={cn(
                  "p-3.5 rounded-xl border transition-all space-y-3",
                  currentLunch.isSpecial
                    ? "bg-[#FEF3C7]/40 border-[#FDE68A]"
                    : "bg-[#F9FAFB] border-[#E4E7EC]"
                )}
              >
                <div
                  onClick={() =>
                    updateSlotMenu(selectedDate, "slot-lunch", {
                      isSpecial: !currentLunch.isSpecial,
                    })
                  }
                  className="flex items-center justify-between cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={currentLunch.isSpecial}
                      onChange={() => {}}
                      className="w-4 h-4 rounded text-[#B45309]"
                    />
                    <span className="text-xs font-bold text-[#101828] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                      Mark as Special Feast Meal
                    </span>
                  </div>
                  <span className="text-[11px] text-[#B45309] font-semibold">
                    Optional Add-on / Non-Veg
                  </span>
                </div>

                {currentLunch.isSpecial && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <Input
                      label="Special Meal Name"
                      placeholder="e.g. Sunday Paneer Feast"
                      value={currentLunch.specialLabel}
                      onChange={(e) =>
                        updateSlotMenu(selectedDate, "slot-lunch", {
                          specialLabel: e.target.value,
                        })
                      }
                    />
                    <Input
                      label="Special Meal Price (₹)"
                      placeholder="120"
                      value={currentLunch.specialPriceRupees}
                      onChange={(e) =>
                        updateSlotMenu(selectedDate, "slot-lunch", {
                          specialPriceRupees: e.target.value,
                        })
                      }
                      leftIcon={<span className="font-bold text-xs">₹</span>}
                      isMono
                    />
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

          {/* DINNER CARD */}
          <Card elevated className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                  <ChefHat className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#101828]">Dinner Menu</h3>
                  <p className="text-xs text-[#667085] font-numeric">
                    Serving: 7:30 PM – 9:30 PM • Cutoff: 5:30 PM IST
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

              {/* Special Meal Toggle for Dinner */}
              <div
                className={cn(
                  "p-3.5 rounded-xl border transition-all space-y-3",
                  currentDinner.isSpecial
                    ? "bg-[#FEF3C7]/40 border-[#FDE68A]"
                    : "bg-[#F9FAFB] border-[#E4E7EC]"
                )}
              >
                <div
                  onClick={() =>
                    updateSlotMenu(selectedDate, "slot-dinner", {
                      isSpecial: !currentDinner.isSpecial,
                    })
                  }
                  className="flex items-center justify-between cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={currentDinner.isSpecial}
                      onChange={() => {}}
                      className="w-4 h-4 rounded text-[#B45309]"
                    />
                    <span className="text-xs font-bold text-[#101828] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                      Mark as Special Feast Meal
                    </span>
                  </div>
                  <span className="text-[11px] text-[#B45309] font-semibold">
                    Optional Add-on / Non-Veg
                  </span>
                </div>

                {currentDinner.isSpecial && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <Input
                      label="Special Meal Name"
                      placeholder="e.g. Sunday Feast / Special Thali"
                      value={currentDinner.specialLabel}
                      onChange={(e) =>
                        updateSlotMenu(selectedDate, "slot-dinner", {
                          specialLabel: e.target.value,
                        })
                      }
                    />
                    <Input
                      label="Special Meal Price (₹)"
                      placeholder="120"
                      value={currentDinner.specialPriceRupees}
                      onChange={(e) =>
                        updateSlotMenu(selectedDate, "slot-dinner", {
                          specialPriceRupees: e.target.value,
                        })
                      }
                      leftIcon={<span className="font-bold text-xs">₹</span>}
                      isMono
                    />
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
        </div>
      </div>
    </AppShell>
  );
}
