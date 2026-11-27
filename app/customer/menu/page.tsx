"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveCustomerMembership } from "@/lib/domain/authGuards";
import {
  UtensilsCrossed,
  Sparkles,
  CalendarDays,
  Clock,
  ChefHat,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { getWeekdayNameIST, getTodayIST, addDaysToDateStr } from "@/lib/domain/date";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";

interface DayMenuPlan {
  dayName: string;
  dateStr: string;
  isToday?: boolean;
  lunch: {
    items: string[];
    special?: string;
    isSpecial?: boolean;
    specialPrice?: number;
  };
  dinner: {
    items: string[];
    special?: string;
    isSpecial?: boolean;
    specialPrice?: number;
  };
}

const DEFAULT_PLAN: DayMenuPlan = {
  dayName: "Today",
  dateStr: "Today",
  lunch: { items: ["Dal", "Roti", "Rice", "Sabzi"] },
  dinner: { items: ["Dal", "Roti", "Rice", "Sabzi"] },
};

function generateDynamicWeeklyMenu(): DayMenuPlan[] {
  const todayIST = getTodayIST();
  const plans: DayMenuPlan[] = [];

  const sampleMeals = [
    { lunch: ["Paneer Bhurji", "Dal Tadka", "3 Butter Rotis", "Steamed Rice", "Cucumber Salad"], dinner: ["Aloo Gobhi Adraki", "Moong Dal", "3 Phulkas", "Jeera Rice", "Semolina Kheer"], special: undefined },
    { lunch: ["Rajma Masala (Punjabi)", "Boondi Raita", "3 Rotis", "Steamed Basmati Rice"], dinner: ["Baingan Bharta (Desi Style)", "Toor Dal", "3 Phulkas", "Rice", "Papad"], special: undefined },
    { lunch: ["Mix Veg Curry", "Dal Fry", "3 Butter Rotis", "Jeera Rice", "Green Salad"], dinner: ["Special Paneer Masala / Seasonal Curry", "Dal Makhani", "3 Butter Phulkas", "Biryani Rice", "Gulab Jamun"], special: "Thursday Special Feast (₹120)" },
    { lunch: ["Chole Bhature / 3 Rotis", "Pulao Rice", "Pickle & Onion", "Masala Buttermilk"], dinner: ["Lauki Kofta Curry", "Panchratna Dal", "3 Phulkas", "Steamed Rice"], special: undefined },
    { lunch: ["Matar Mushroom / Soya Chaap", "Dal Tadka", "3 Butter Rotis", "Rice"], dinner: ["Sev Tamatar (Kathiyawadi)", "Kadhi Pakoda", "Khichdi & 3 Rotis"], special: undefined },
    { lunch: ["Kadhai Paneer", "Yellow Dal", "3 Phulkas", "Jeera Rice", "Boondi Raita"], dinner: ["Pav Bhaji (Butter Toasted) / Dal Khichdi", "Gulab Jamun"], special: undefined },
    { lunch: ["Special Veg Biryani with Raita", "Paneer Tikka Masala", "3 Naan / Roti"], dinner: ["Light Khichdi & Moong Dal", "Roasted Papad", "Fruit Custard"], special: "Sunday Grand Feast" },
  ];

  for (let offset = -2; offset <= 4; offset++) {
    const isoDate = addDaysToDateStr(todayIST, offset);
    const dayName = getWeekdayNameIST(isoDate, "long");
    const d = new Date(`${isoDate}T12:00:00+05:30`);
    const dateFormatted = new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      timeZone: "Asia/Kolkata",
    }).format(d);
    const isToday = offset === 0;
    const mealIdx = ((offset + 2) % sampleMeals.length + sampleMeals.length) % sampleMeals.length;
    const sample = sampleMeals[mealIdx];

    plans.push({
      dayName,
      dateStr: dateFormatted,
      isToday,
      lunch: { items: sample.lunch },
      dinner: { items: sample.dinner, special: sample.special },
    });
  }

  return plans;
}

export default function CustomerMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0F5132]" />
        </div>
      }
    >
      <CustomerMenuContent />
    </Suspense>
  );
}

function CustomerMenuContent() {
  const router = useRouter();
  const { t } = useLanguage();
  const [menuPlans, setMenuPlans] = useState<DayMenuPlan[]>([]);
  const [selectedDayIndex, setSelectedDayIndex] = useState(2); // Today (offset 0)
  const [activeMessName, setActiveMessName] = useState("");
  const [activeMessCode, setActiveMessCode] = useState("");
  const [activeUserName, setActiveUserName] = useState("");

  useEffect(() => {
    setMenuPlans(generateDynamicWeeklyMenu());
    const supabase = createClient();
    resolveCustomerMembership(supabase, router).then(async (authCtx) => {
      if (!authCtx) return;

      setActiveMessName(authCtx.activeMembership.messName);
      setActiveMessCode(authCtx.activeMembership.messCode);
      setActiveUserName(authCtx.profile.fullName);

      const messId = authCtx.activeMembership.messId;
      const { data } = await supabase
        .from("menus")
        .select("date, items, is_special, special_price, special_price_paise, special_label, meal_slots(name)")
        .eq("mess_id", messId);

      if (data && data.length > 0) {
        setMenuPlans((prev) =>
          prev.map((day) => {
            const matching = (data as any[]).filter((m) => m.date.includes(day.dateStr.split(" ")[0]));
            if (matching.length > 0) {
              const lunchRow = matching.find((m) => m.meal_slots?.name === "Lunch");
              const dinnerRow = matching.find((m) => m.meal_slots?.name === "Dinner");
              return {
                ...day,
                lunch: lunchRow
                  ? {
                      items: lunchRow.items,
                      special: lunchRow.special_label,
                      isSpecial: !!lunchRow.is_special,
                      specialPrice: lunchRow.special_price != null ? Number(lunchRow.special_price) : (lunchRow.special_price_paise ? lunchRow.special_price_paise / 100 : undefined),
                    }
                  : day.lunch,
                dinner: dinnerRow
                  ? {
                      items: dinnerRow.items,
                      special: dinnerRow.special_label,
                      isSpecial: !!dinnerRow.is_special,
                      specialPrice: dinnerRow.special_price != null ? Number(dinnerRow.special_price) : (dinnerRow.special_price_paise ? dinnerRow.special_price_paise / 100 : undefined),
                    }
                  : day.dinner,
              };
            }
            return day;
          })
        );
      }
    });
  }, [router]);

  const currentPlan = menuPlans[selectedDayIndex] || menuPlans[0] || DEFAULT_PLAN;

  return (
    <AppShell
      role="customer"
      activeTab="menu"
      messName={activeMessName}
      messCode={activeMessCode}
      userName={activeUserName}
    >
      <div className="space-y-4 max-w-lg mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#101828] tracking-tight">
              {t("navMenu")}
            </h1>
            <p className="text-xs text-[#475467]">
              Freshly prepared home-style food • Desi Ghee
            </p>
          </div>
          <Badge variant="emerald" size="sm" dot>
            Verified Pure Veg + Non-Veg
          </Badge>
        </div>

        {/* 7-Day Day Selector Bar */}
        <div className="overflow-x-auto pb-1 scrollbar-none">
          <div className="flex items-center gap-1.5 min-w-max">
            {menuPlans.map((day, idx) => {
              const isSelected = selectedDayIndex === idx;
              return (
                <button
                  key={day.dayName}
                  type="button"
                  onClick={() => setSelectedDayIndex(idx)}
                  className={cn(
                    "px-3 py-2 rounded-xl border text-center transition-all flex flex-col items-center justify-center min-w-[62px] touch-target",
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
                    {day.isToday ? "Today" : day.dayName.slice(0, 3)}
                  </span>
                  <span className="text-xs font-numeric font-bold mt-0.5">
                    {day.dateStr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Dishes Cards */}
        <div className="space-y-4">
          {/* Lunch Card */}
          <Card elevated className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#101828]">
                    Lunch Menu • {currentPlan.dayName}
                  </h3>
                  <span className="text-[11px] text-[#667085] font-numeric">
                    12:30 PM - 02:30 PM
                  </span>
                </div>
              </div>
              <Badge variant="neutral" size="sm">
                Half ₹60 • Full ₹80
              </Badge>
            </div>

            {(currentPlan.lunch.isSpecial || currentPlan.lunch.special) && (
              <div className="p-2.5 bg-[#FEF3C7] border border-[#FDE68A] rounded-lg text-xs font-bold text-[#B45309] flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                  <span>{currentPlan.lunch.special || t("specialMealBadge")}</span>
                </div>
                <Badge variant="amber" size="sm" className="font-numeric">
                  {t("specialMealPriceTag").replace("{price}", String(currentPlan.lunch.specialPrice || 120))}
                </Badge>
              </div>
            )}

            <div className="p-3 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC] text-xs text-[#101828] space-y-1.5">
              {currentPlan.lunch.items.map((dish, i) => (
                <p key={i} className="font-medium">
                  • {dish}
                </p>
              ))}
            </div>
          </Card>

          {/* Dinner Card */}
          <Card elevated className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                  <ChefHat className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#101828]">
                    Dinner Menu • {currentPlan.dayName}
                  </h3>
                  <span className="text-[11px] text-[#667085] font-numeric">
                    07:30 PM - 09:30 PM
                  </span>
                </div>
              </div>
              <Badge variant="neutral" size="sm">
                Half ₹60 • Full ₹80
              </Badge>
            </div>

            {(currentPlan.dinner.isSpecial || currentPlan.dinner.special) && (
              <div className="p-2.5 bg-[#FEF3C7] border border-[#FDE68A] rounded-lg text-xs font-bold text-[#B45309] flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                  <span>{currentPlan.dinner.special || t("specialMealBadge")}</span>
                </div>
                <Badge variant="amber" size="sm" className="font-numeric">
                  {t("specialMealPriceTag").replace("{price}", String(currentPlan.dinner.specialPrice || 120))}
                </Badge>
              </div>
            )}

            <div className="p-3 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC] text-xs text-[#101828] space-y-1.5">
              {currentPlan.dinner.items.map((dish, i) => (
                <p key={i} className="font-medium">
                  • {dish}
                </p>
              ))}
            </div>
          </Card>
        </div>

        {/* Shortcut to Today skip action */}
        <div className="pt-2">
          <Link href="/customer/today" className="block">
            <div className="p-3 bg-white border border-[#E4E7EC] rounded-xl flex items-center justify-between text-xs hover:border-[#0F5132] transition-colors">
              <span className="font-bold text-[#101828]">
                Going out tonight? Mark skip before 07:30 PM
              </span>
              <span className="text-[#0F5132] font-bold flex items-center gap-1">
                <span>Go to Today</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
