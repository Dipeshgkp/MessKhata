"use client";

import React, { useState } from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  Info,
  ShieldCheck,
  RotateCcw,
  ChevronDown,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatPaise } from "@/lib/domain/currency";
import { cn } from "@/lib/utils";

export function LiveMealCard() {
  const [portion, setPortion] = useState<"HALF" | "FULL" | "CUSTOM">("FULL");
  const [customPortion, setCustomPortion] = useState<{ id: string; name: string; pricePaise: number } | null>(null);
  const [status, setStatus] = useState<"EATING" | "SKIPPED">("EATING");
  const [specialAddon, setSpecialAddon] = useState<boolean>(false);
  const [showSkipAlert, setShowSkipAlert] = useState<boolean>(false);

  const sampleCustomOptions = [
    { id: "c-1", name: "Paneer Butter Masala Thali", pricePaise: 11000 },
    { id: "c-2", name: "Kaju Curry Special Thali", pricePaise: 12000 },
  ];

  const fullPricePaise = 8000; // ₹80
  const halfPricePaise = 6000; // ₹60
  const addonPaise = 2000; // ₹20 extra sweet

  const currentMealPaise =
    status === "SKIPPED"
      ? 0
      : (portion === "CUSTOM" && customPortion
          ? customPortion.pricePaise
          : portion === "FULL"
          ? fullPricePaise
          : halfPricePaise) + (specialAddon ? addonPaise : 0);

  const handleSkipToggle = () => {
    if (status === "EATING") {
      setStatus("SKIPPED");
      setShowSkipAlert(true);
    } else {
      setStatus("EATING");
      setShowSkipAlert(false);
    }
  };

  return (
    <Card elevated className="w-full max-w-md mx-auto overflow-hidden border-[#D0D5DD]/80">
      {/* Meal Header */}
      <div className="bg-[#0F5132] text-white p-4 sm:p-5 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs uppercase font-bold tracking-wider text-[#A7F3D0]">
              Dinner Slot
            </span>
            <span className="text-white/40">•</span>
            <span className="text-xs text-white/90 font-medium">Today</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold tracking-tight">
            Campus Tiffin
          </h3>
        </div>
        <div className="text-right">
          <Badge
            variant={status === "EATING" ? "emerald" : "danger"}
            size="md"
            dot
            className={cn(
              "font-numeric",
              status === "EATING"
                ? "bg-[#ECFDF3] text-[#0F5132] border-[#A7F3D0]"
                : "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]"
            )}
          >
            {status === "EATING" ? "Eating (Confirmed)" : "Meal Skipped"}
          </Badge>
          <p className="text-[11px] text-white/70 mt-1 font-numeric">
            Served 7:30 - 9:30 PM
          </p>
        </div>
      </div>

      {/* Cutoff Timer Warning Banner */}
      <div className="bg-[#FEF3C7] border-b border-[#FDE68A] px-4 py-2.5 flex items-center justify-between text-xs text-[#B45309]">
        <div className="flex items-center gap-1.5 font-semibold">
          <Clock className="w-4 h-4 text-[#B45309] shrink-0" />
          <span>Cutoff in 42m</span>
          <span className="text-[#B45309]/50">•</span>
          <span className="font-normal">07:30 PM IST</span>
        </div>
        <span className="text-[11px] bg-white/70 px-2 py-0.5 rounded font-medium border border-[#FDE68A]">
          Auto-Locks
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Menu Items Preview */}
        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-[#667085] uppercase tracking-wider mb-2">
            <span>Tonight&apos;s Menu</span>
            <span className="text-[11px] font-bold text-[#0F5132] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Pure Veg &amp; Fresh
            </span>
          </div>
          <div className="p-3 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC] text-xs sm:text-sm text-[#101828] space-y-1">
            <p className="font-semibold text-[#101828]">
              • Shahi Paneer + Dal Tadka
            </p>
            <p className="text-[#475467]">
              • 3 Phulkas (Desi Ghee) + Jeera Rice
            </p>
            <p className="text-[#475467]">• Cucumber Salad &amp; Gulab Jamun</p>
          </div>
        </div>

        {/* Portion Selector (Half vs Full) */}
        <div>
          <label className="block text-xs font-semibold text-[#344054] mb-1.5">
            Select Your Portion
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={status === "SKIPPED"}
              onClick={() => {
                setPortion("HALF");
                setCustomPortion(null);
              }}
              className={cn(
                "p-3 rounded-lg border text-left transition-all relative touch-target flex flex-col justify-between",
                portion === "HALF" && status === "EATING"
                  ? "border-[#0F5132] bg-[#ECFDF3] shadow-xs ring-1 ring-[#0F5132]"
                  : "border-[#D0D5DD] bg-white hover:border-[#98A2B3]",
                status === "SKIPPED" && "opacity-50 cursor-not-allowed"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#101828]">Half Diet</span>
                {portion === "HALF" && status === "EATING" && (
                  <CheckCircle2 className="w-4 h-4 text-[#0F5132]" />
                )}
              </div>
              <p className="text-[11px] text-[#475467] mt-0.5">2 Rotis + Bowl</p>
              <p className="text-sm font-bold font-numeric text-[#0F5132] mt-1.5">
                {formatPaise(halfPricePaise)}
              </p>
            </button>

            <button
              type="button"
              disabled={status === "SKIPPED"}
              onClick={() => {
                setPortion("FULL");
                setCustomPortion(null);
              }}
              className={cn(
                "p-3 rounded-lg border text-left transition-all relative touch-target flex flex-col justify-between",
                portion === "FULL" && status === "EATING"
                  ? "border-[#0F5132] bg-[#ECFDF3] shadow-xs ring-1 ring-[#0F5132]"
                  : "border-[#D0D5DD] bg-white hover:border-[#98A2B3]",
                status === "SKIPPED" && "opacity-50 cursor-not-allowed"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#101828]">Full Diet</span>
                {portion === "FULL" && status === "EATING" && (
                  <CheckCircle2 className="w-4 h-4 text-[#0F5132]" />
                )}
              </div>
              <p className="text-[11px] text-[#475467] mt-0.5">3 Rotis + Unlimited</p>
              <p className="text-sm font-bold font-numeric text-[#0F5132] mt-1.5">
                {formatPaise(fullPricePaise)}
              </p>
            </button>
          </div>

          {/* More Options / Special Thali Dropdown */}
          <div className="pt-2">
            <div className="relative">
              <select
                disabled={status === "SKIPPED"}
                value={portion === "CUSTOM" && customPortion ? customPortion.id : ""}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    setPortion("FULL");
                    setCustomPortion(null);
                    return;
                  }
                  const match = sampleCustomOptions.find((o) => o.id === val);
                  if (match) {
                    setPortion("CUSTOM");
                    setCustomPortion(match);
                  }
                }}
                className={cn(
                  "w-full h-11 text-xs font-semibold rounded-lg border px-3 pr-10 transition-all appearance-none [appearance:none] [-webkit-appearance:none] [-moz-appearance:none] bg-none [&::-ms-expand]:hidden cursor-pointer",
                  portion === "CUSTOM" && status === "EATING"
                    ? "bg-[#ECFDF3] border-[#0F5132] text-[#0F5132] ring-1 ring-[#0F5132] font-bold"
                    : "bg-[#F9FAFB] border-[#D0D5DD] text-[#344054] hover:bg-white",
                  status === "SKIPPED" && "opacity-50 cursor-not-allowed"
                )}
              >
                <option value="">
                  {portion === "CUSTOM" && customPortion
                    ? `Active: ${customPortion.name} (${formatPaise(customPortion.pricePaise)})`
                    : "More Options / Special Thali (Select option)..."}
                </option>
                {sampleCustomOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.name} — {formatPaise(opt.pricePaise)}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#667085]">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
            {portion === "CUSTOM" && status === "EATING" && customPortion && (
              <div className="flex items-center justify-between text-[11px] text-[#0F5132] pt-1 px-1">
                <span className="font-semibold flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Selected: {customPortion.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPortion("FULL");
                    setCustomPortion(null);
                  }}
                  className="text-[11px] font-bold text-[#667085] hover:text-[#101828] underline"
                >
                  Reset to Standard Diet
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional Addon Checkbox */}
        <div
          onClick={() => status === "EATING" && setSpecialAddon(!specialAddon)}
          className={cn(
            "flex items-center justify-between p-3 rounded-lg border border-[#E4E7EC] text-xs transition-colors cursor-pointer select-none",
            specialAddon && status === "EATING"
              ? "bg-[#FEF3C7] border-[#FDE68A]"
              : "bg-white hover:bg-[#F9FAFB]",
            status === "SKIPPED" && "opacity-50 pointer-events-none"
          )}
        >
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={specialAddon && status === "EATING"}
              onChange={() => {}}
              className="w-4 h-4 rounded text-[#0F5132] focus:ring-[#0F5132] cursor-pointer"
            />
            <span className="font-medium text-[#101828]">
              Extra Sweet Bowl (Gulab Jamun)
            </span>
          </div>
          <span className="font-bold font-numeric text-[#B45309]">
            +{formatPaise(addonPaise)}
          </span>
        </div>

        {/* Skip Notice Banner */}
        {showSkipAlert && (
          <div className="p-3 bg-[#FEF3F2] border border-[#FECDCA] rounded-lg text-xs text-[#B42318] flex items-start gap-2 animate-in fade-in">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Meal Marked as Skipped</p>
              <p className="text-[11px] text-[#912018] mt-0.5">
                ₹0 debited. The kitchen has been alerted not to cook your plate.
              </p>
            </div>
          </div>
        )}

        {/* Cost Summary & Quick Action */}
        <div className="pt-3 border-t border-[#F2F4F7] flex items-center justify-between">
          <div>
            <p className="text-[11px] text-[#667085] uppercase tracking-wider font-semibold">
              Today&apos;s Cost
            </p>
            <p className="text-xl font-extrabold font-numeric text-[#101828]">
              {formatPaise(currentMealPaise)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {status === "EATING" ? (
              <Button
                variant="danger"
                size="md"
                onClick={handleSkipToggle}
                leftIcon={<XCircle className="w-4 h-4" />}
                className="bg-[#B42318] hover:bg-[#912018]"
              >
                Skip Dinner
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                onClick={handleSkipToggle}
                leftIcon={<RotateCcw className="w-4 h-4" />}
              >
                Eat Dinner
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#667085]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0F5132]" />
          <span>Cutoff strictly enforced at 07:30 PM IST</span>
        </div>
      </div>
    </Card>
  );
}
