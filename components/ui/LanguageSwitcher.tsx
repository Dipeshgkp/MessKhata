"use client";

import React from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { Language } from "@/lib/i18n/translations";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  className?: string;
  variant?: "header" | "card" | "inline";
}

const LANGUAGES: { id: Language; label: string; shortLabel: string }[] = [
  { id: "en", label: "English", shortLabel: "EN" },
  { id: "hi", label: "हिंदी", shortLabel: "हिंदी" },
  { id: "mr", label: "मराठी", shortLabel: "मराठी" },
];

export function LanguageSwitcher({ className, variant = "header" }: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguage();

  if (variant === "card") {
    return (
      <div className={cn("grid grid-cols-3 gap-2", className)}>
        {LANGUAGES.map((item) => {
          const isActive = language === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setLanguage(item.id)}
              className={cn(
                "py-2.5 px-3 rounded-xl text-xs font-bold border transition-all text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer",
                isActive
                  ? "bg-[#0F5132] text-white border-[#0F5132] shadow-sm"
                  : "bg-white text-[#344054] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              )}
            >
              <span className="text-sm font-extrabold">{item.shortLabel}</span>
              <span className={cn("text-[10px]", isActive ? "text-[#A7F3D0]" : "text-[#667085]")}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  // Header compact pill switcher (default)
  return (
    <div
      role="group"
      aria-label="Language selector"
      className={cn(
        "inline-flex items-center bg-[#F2F4F7] p-0.5 rounded-lg border border-[#E4E7EC] shrink-0 select-none",
        className
      )}
    >
      {LANGUAGES.map((item) => {
        const isActive = language === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setLanguage(item.id)}
            className={cn(
              "px-1.5 xs:px-2 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer whitespace-nowrap min-h-[30px] sm:min-h-[32px] flex items-center justify-center",
              isActive
                ? "bg-white text-[#0F5132] shadow-xs font-extrabold"
                : "text-[#475467] hover:text-[#101828]"
            )}
            title={`Switch to ${item.label}`}
          >
            {item.shortLabel}
          </button>
        );
      })}
    </div>
  );
}
