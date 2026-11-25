"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Calendar,
  IndianRupee,
  Share2,
  UtensilsCrossed,
  ChevronDown,
  ChevronUp,
  X,
  ArrowRight,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isCompleted: boolean;
}

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  {
    id: "schedule",
    title: "Set Schedule & Timings",
    description: "Serving hours and cutoffs for Morning, Lunch, Dinner",
    href: "/owner/setup?step=2",
    icon: Calendar,
    isCompleted: true,
  },
  {
    id: "prices",
    title: "Add Meal Portions & Prices",
    description: "Configure Half (₹60), Full (₹80) and default portion",
    href: "/owner/setup?step=3",
    icon: IndianRupee,
    isCompleted: true,
  },
  {
    id: "join",
    title: "Share Join Link with Students",
    description: "Print QR standee or copy 6-char mess code",
    href: "/owner/setup?step=1",
    icon: Share2,
    isCompleted: true,
  },
  {
    id: "menu",
    title: "Publish First Menu",
    description: "Post today's sabji, dal, and roti for students to see",
    href: "/owner/menu",
    icon: UtensilsCrossed,
    isCompleted: false,
  },
];

export function OwnerSetupChecklist({
  messName = "Annapurna Tiffin Service",
}: {
  messName?: string;
}) {
  const [items, setItems] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const completedCount = items.filter((i) => i.isCompleted).length;
  const isAllCompleted = completedCount === items.length;
  const progressPercent = Math.round((completedCount / items.length) * 100);

  const toggleItem = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isCompleted: !item.isCompleted } : item
      )
    );
  };

  if (isDismissed || (isAllCompleted && isCollapsed)) {
    return null;
  }

  return (
    <Card className="border-[#A7F3D0] bg-[#ECFDF3]/40 shadow-xs overflow-hidden transition-all">
      {/* Header Bar */}
      <div className="p-3 sm:p-4 flex items-center justify-between gap-2 border-b border-[#A7F3D0]/60 bg-white/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center shrink-0">
            <span className="font-numeric text-xs font-bold text-[#0F5132]">
              {completedCount}/{items.length}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-[#101828] truncate">
              Mess Setup Checklist
            </h3>
            <p className="text-[11px] text-[#475467] truncate">
              {isAllCompleted
                ? "All 4 setup steps complete! Kitchen is ready."
                : `${items.length - completedCount} action remaining to launch ${messName}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Badge
            variant={isAllCompleted ? "emerald" : "amber"}
            size="sm"
            className="font-numeric font-bold text-[10px]"
          >
            {progressPercent}% Complete
          </Badge>

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 text-[#667085] hover:text-[#101828] rounded hover:bg-[#E4E7EC]/50 transition-colors"
            aria-label={isCollapsed ? "Expand checklist" : "Collapse checklist"}
          >
            {isCollapsed ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>

          {isAllCompleted && (
            <button
              type="button"
              onClick={() => setIsDismissed(true)}
              className="p-1 text-[#667085] hover:text-[#101828] rounded hover:bg-[#E4E7EC]/50 transition-colors"
              aria-label="Dismiss checklist"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[#E4E7EC] h-1.5">
        <div
          className="bg-[#0F5132] h-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Checklist Items */}
      {!isCollapsed && (
        <div className="p-2 sm:p-3 divide-y divide-[#E4E7EC]/70">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "p-2.5 rounded-lg flex items-center justify-between gap-3 transition-all hover:bg-white/80 group",
                  item.isCompleted ? "opacity-75" : "bg-white/60 shadow-2xs"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={(e) => toggleItem(item.id, e)}
                    className="shrink-0 p-0.5 rounded-full hover:scale-110 transition-transform"
                    aria-label={item.isCompleted ? "Mark incomplete" : "Mark complete"}
                  >
                    {item.isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-[#0F5132] fill-[#ECFDF3]" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#98A2B3]" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <p
                      className={cn(
                        "text-xs font-bold text-[#101828] truncate",
                        item.isCompleted && "line-through text-[#667085]"
                      )}
                    >
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#667085] truncate">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 text-xs font-bold text-[#0F5132] opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
