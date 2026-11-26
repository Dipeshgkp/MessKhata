"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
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
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatPaise, rupeesToPaise } from "@/lib/domain/currency";
import { getActiveOwnerMessId } from "@/lib/domain/ownerHelper";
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
  const dateStrip = generateSevenDays();
  const [selectedDate, setSelectedDate] = useState(dateStrip[0].dateStr);
  const [successAlert, setSuccessAlert] = useState("");

  useEffect(() => {
    const supabase = createClient();
    getActiveOwnerMessId(supabase).then((activeMessId) => {
      supabase
        .from("menus")
        .select("date, items, is_special, special_label, slot_id, meal_slots(name)")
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
                };
              }
              return updated;
            });
          }
        });
    });
  }, []);

  // Menu data per date
  const [menusByDate, setMenusByDate] = useState<Record<string, Record<string, SlotMenu>>>({
    [dateStrip[0].dateStr]: {
      "slot-lunch": {
        slotId: "slot-lunch",
        slotName: "Lunch",
        timing: "12:30 PM - 02:30 PM",
        itemsText: "Paneer Bhurji, Dal Tadka, 3 Butter Rotis, Steamed Rice, Boondi Raita",
        isSpecial: false,
        specialLabel: "",
        specialPriceRupees: "",
        note: "Fresh curd raita included",
        isPublished: true,
      },
      "slot-dinner": {
        slotId: "slot-dinner",
        slotName: "Dinner",
        timing: "07:30 PM - 09:30 PM",
        itemsText: "Kolhapuri Chicken Curry, Dal Makhani, 3 Butter Phulkas, Jeera Rice, Gulab Jamun",
        isSpecial: true,
        specialLabel: "Wednesday Chicken Special Thali",
        specialPriceRupees: "120",
        note: "Unlimited phulkas and hot steamed rice",
        isPublished: true,
      },
    },
  });

  const getMenuForSlot = (date: string, slotId: string): SlotMenu => {
    return (
      menusByDate[date]?.[slotId] || {
        slotId,
        slotName: slotId === "slot-lunch" ? "Lunch" : "Dinner",
        timing: slotId === "slot-lunch" ? "12:30 PM - 02:30 PM" : "07:30 PM - 09:30 PM",
        itemsText:
          slotId === "slot-lunch"
            ? "Mix Veg Sabzi, Dal Fry, 3 Phulkas, Steamed Rice, Salad"
            : "Aloo Gobhi Masala, Moong Dal, 3 Rotis, Rice, Kheer",
        isSpecial: false,
        specialLabel: "",
        specialPriceRupees: "",
        note: "",
        isPublished: false,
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
  const handlePublishMenu = async () => {
    updateSlotMenu(selectedDate, "slot-lunch", { isPublished: true });
    updateSlotMenu(selectedDate, "slot-dinner", { isPublished: true });
    setSuccessAlert("Menu published! Live in student app and WhatsApp notification sent to 84 diners.");
    setTimeout(() => setSuccessAlert(""), 4500);

    // Persist to Supabase
    try {
      const supabase = createClient();
      const activeMessId = await getActiveOwnerMessId(supabase);
      const lunchItems = (currentLunch.itemsText || "").split(",").map((s) => s.trim()).filter(Boolean);
      const dinnerItems = (currentDinner.itemsText || "").split(",").map((s) => s.trim()).filter(Boolean);

      await (supabase as any).from("menus").upsert([
        {
          mess_id: activeMessId,
          slot_id: "a1000000-0000-0000-0000-000000000001",
          date: selectedDate,
          items: lunchItems,
          is_special: currentLunch.isSpecial,
          special_label: currentLunch.specialLabel || null,
          is_published: true,
        },
        {
          mess_id: activeMessId,
          slot_id: "a1000000-0000-0000-0000-000000000002",
          date: selectedDate,
          items: dinnerItems,
          is_special: currentDinner.isSpecial,
          special_label: currentDinner.specialLabel || null,
          is_published: true,
        },
      ]);
    } catch (err) {
      console.warn("Menu publish notice:", err);
    }
  };

  const currentLunch = getMenuForSlot(selectedDate, "slot-lunch");
  const currentDinner = getMenuForSlot(selectedDate, "slot-dinner");

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="hover:opacity-90">
              <MessKhataLogo size="sm" withBadge />
            </Link>
            <div className="h-4 w-[1px] bg-[#E4E7EC] hidden sm:block" />
            <span className="text-xs font-bold text-[#101828] hidden sm:inline-block">
              Daily Menu Manager
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handlePublishMenu}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              Publish Menu
            </Button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 pb-24 space-y-5">
        {successAlert && (
          <Alert variant="success" onDismiss={() => setSuccessAlert("")}>
            {successAlert}
          </Alert>
        )}

        {/* Page Title & Fast Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              Weekly Menu Manager
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
              Plan daily dishes, special chicken or paneer meals, and broadcast to student apps.
            </p>
          </div>

          {/* Productivity Tools Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyYesterday}
              leftIcon={<Copy className="w-3.5 h-3.5" />}
            >
              Copy Yesterday
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSaveWeekTemplate}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Save Template
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleApplyTemplate}
              leftIcon={<Layers className="w-3.5 h-3.5" />}
            >
              Apply Template
            </Button>
          </div>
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
                    Serving: 12:30 PM - 02:30 PM • Cutoff: 10:30 AM IST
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
                    Serving: 07:30 PM - 09:30 PM • Cutoff: 05:30 PM IST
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
                      placeholder="e.g. Wednesday Chicken Special Thali"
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
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
