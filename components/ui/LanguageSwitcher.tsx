"use client";

import React, { useState, useRef, useEffect } from "react";
import { Globe, Check, ChevronDown } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { Language } from "@/lib/i18n/translations";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  className?: string;
  variant?: "header" | "card" | "inline";
}

const LANGUAGES: { id: Language; label: string; badge: string; nativeName: string }[] = [
  { id: "en", label: "English", badge: "EN", nativeName: "English" },
  { id: "hi", label: "हिंदी (Hindi)", badge: "हि", nativeName: "हिंदी" },
  { id: "mr", label: "मराठी (Marathi)", badge: "म", nativeName: "मराठी" },
];

export function LanguageSwitcher({ className, variant = "header" }: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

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
              <span className="text-sm font-extrabold">{item.badge}</span>
              <span className={cn("text-[10px]", isActive ? "text-[#A7F3D0]" : "text-[#667085]")}>
                {item.nativeName}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const currentLang = LANGUAGES.find((l) => l.id === language) || LANGUAGES[0];

  return (
    <div ref={dropdownRef} className={cn("relative inline-block text-left shrink-0", className)}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer transition-colors shadow-2xs select-none"
        aria-haspopup="true"
        aria-expanded={isOpen}
        title="Change Language / भाषा बदलें"
      >
        <Globe className="w-4 h-4 text-slate-500 shrink-0" />
        <span className="text-sm font-medium text-slate-800 tracking-wide" suppressHydrationWarning>{currentLang.badge}</span>
        <ChevronDown className={cn("w-3.5 h-3.5 text-slate-400 transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          className="absolute right-0 mt-2 w-36 rounded-xl shadow-lg border border-slate-200 bg-white p-1 z-50 animate-in fade-in zoom-in-95 duration-100"
        >
          {LANGUAGES.map((item) => {
            const isActive = language === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setLanguage(item.id);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer text-left",
                  isActive
                    ? "bg-[#ECFDF3] text-[#0F5132] font-semibold"
                    : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <span>{item.label}</span>
                {isActive && <Check className="w-3.5 h-3.5 text-[#0F5132] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
