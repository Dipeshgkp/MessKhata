"use client";

import React from "react";
import { Clock, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { splitTime24h, joinTime24h } from "@/lib/utils/timeFormat";

export interface TimePicker12hProps {
  label?: string;
  value: string; // 24-hour time string e.g. "12:30", "19:30"
  onChange: (time24: string) => void;
  disabled?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  id?: string;
}

const STANDARD_MINUTES = ["00", "15", "30", "45"];

export function TimePicker12h({
  label,
  value,
  onChange,
  disabled = false,
  error,
  hint,
  className,
  id,
}: TimePicker12hProps) {
  const { hour12, minute, period } = splitTime24h(value);

  // If the passed minute isn't in standard intervals, include it so custom DB values display accurately
  const minuteOptions = React.useMemo(() => {
    if (STANDARD_MINUTES.includes(minute)) {
      return STANDARD_MINUTES;
    }
    return [...STANDARD_MINUTES, minute].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  }, [minute]);

  const handleHourChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newHour = parseInt(e.target.value, 10);
    const newTime24 = joinTime24h(newHour, minute, period);
    onChange(newTime24);
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMinute = e.target.value;
    const newTime24 = joinTime24h(hour12, newMinute, period);
    onChange(newTime24);
  };

  const handlePeriodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newPeriod = e.target.value as "AM" | "PM";
    const newTime24 = joinTime24h(hour12, minute, newPeriod);
    onChange(newTime24);
  };

  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className={cn("w-full flex flex-col gap-1.5 text-left", className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold text-[#344054] select-none"
        >
          {label}
        </label>
      )}

      <div
        className={cn(
          "relative flex items-center justify-between h-11 w-full rounded-lg border bg-white px-2.5 sm:px-3 text-sm transition-all shadow-[0_1px_2px_rgba(16,24,40,0.05)]",
          error
            ? "border-[#FDA29B] focus-within:border-[#B42318] focus-within:ring-2 focus-within:ring-[#FDA29B]/30"
            : "border-[#D0D5DD] hover:border-[#98A2B3] focus-within:border-[#0F5132] focus-within:ring-2 focus-within:ring-[#ECFDF3]",
          disabled && "bg-[#F9FAFB] opacity-60 cursor-not-allowed"
        )}
      >
        <div className="flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-[#667085] shrink-0" />

          {/* Hour Select */}
          <div className="relative inline-flex items-center">
            <select
              id={inputId}
              value={hour12}
              onChange={handleHourChange}
              disabled={disabled}
              aria-label={`${label || "Time"} Hour`}
              className="appearance-none bg-transparent pl-1 pr-4 py-1 text-sm font-bold text-[#101828] font-numeric cursor-pointer focus:outline-none focus:text-[#0F5132] hover:bg-[#F2F4F7] rounded transition-colors"
            >
              {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
                <option key={h} value={h} className="text-[#101828] font-medium font-numeric">
                  {h}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 text-[#98A2B3] absolute right-0 pointer-events-none" />
          </div>

          <span className="font-bold text-[#667085] select-none">:</span>

          {/* Minute Select */}
          <div className="relative inline-flex items-center">
            <select
              value={minute}
              onChange={handleMinuteChange}
              disabled={disabled}
              aria-label={`${label || "Time"} Minute`}
              className="appearance-none bg-transparent pl-1 pr-4 py-1 text-sm font-bold text-[#101828] font-numeric cursor-pointer focus:outline-none focus:text-[#0F5132] hover:bg-[#F2F4F7] rounded transition-colors"
            >
              {minuteOptions.map((m) => (
                <option key={m} value={m} className="text-[#101828] font-medium font-numeric">
                  {m}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 text-[#98A2B3] absolute right-0 pointer-events-none" />
          </div>
        </div>

        {/* AM / PM Segmented Select */}
        <div className="relative inline-flex items-center shrink-0">
          <select
            value={period}
            onChange={handlePeriodChange}
            disabled={disabled}
            aria-label={`${label || "Time"} AM or PM`}
            className="appearance-none pl-2.5 pr-5 py-1 text-xs font-extrabold uppercase rounded-md cursor-pointer transition-colors focus:outline-none bg-[#ECFDF3] text-[#0F5132] border border-[#A7F3D0] hover:bg-[#D1FAE5]"
          >
            <option value="AM" className="bg-white text-[#101828] font-bold">
              AM
            </option>
            <option value="PM" className="bg-white text-[#101828] font-bold">
              PM
            </option>
          </select>
          <ChevronDown className="w-3 h-3 text-[#0F5132] absolute right-1.5 pointer-events-none" />
        </div>
      </div>

      {hint && !error && (
        <p className="text-[11px] text-[#667085]">{hint}</p>
      )}
      {error && (
        <p className="text-[11px] text-[#D92D20] font-medium">{error}</p>
      )}
    </div>
  );
}
