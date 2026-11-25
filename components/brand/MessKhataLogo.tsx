import React from "react";
import { cn } from "@/lib/utils";

interface MessKhataLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "full" | "mark" | "stacked";
  withBadge?: boolean;
  className?: string;
  badgeClassName?: string;
}

export function MessKhataMark({
  size = 40,
  withBadge = false,
  className,
}: {
  size?: number;
  withBadge?: boolean;
  className?: string;
}) {
  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="MessKhata Tiffin Icon"
    >
      {/* 3-Tier Indian Tiffin Dabba */}
      {/* Carrier Top Handle */}
      <rect
        x="22"
        y="6"
        width="20"
        height="10"
        rx="2.5"
        stroke="#0F5132"
        strokeWidth="3"
        fill="none"
      />

      {/* Top Handle Latch / Clasp in Warm Amber */}
      <rect
        x="27"
        y="12"
        width="10"
        height="12"
        rx="2"
        fill="#B45309"
      />

      {/* Steam / Aroma / Checkmark Accent */}
      <path
        d="M38 4C40 2.5 43 3.5 44 5.5"
        stroke="#B45309"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Tier 1 (Top Container) */}
      {/* Side Amber Panels */}
      <rect x="13" y="18" width="38" height="11" rx="2" fill="#B45309" />
      {/* Emerald Center */}
      <rect x="20" y="18" width="24" height="11" fill="#0F5132" />

      {/* Tier 2 (Middle Container) */}
      {/* Side Amber Panels */}
      <rect x="13" y="31" width="38" height="11" rx="2" fill="#B45309" />
      {/* Emerald Center */}
      <rect x="20" y="31" width="24" height="11" fill="#0F5132" />

      {/* Tier 3 (Bottom Container) */}
      {/* Side Amber Panels */}
      <rect x="13" y="44" width="38" height="12" rx="3" fill="#B45309" />
      {/* Emerald Center */}
      <rect x="20" y="44" width="24" height="12" rx="1" fill="#0F5132" />

      {/* Carrier Outer Frame & Locking Latches */}
      {/* Outer green bracket frame */}
      <path
        d="M10 20V50C10 52.2 11.8 54 14 54H50C52.2 54 54 52.2 54 50V20"
        stroke="#0F5132"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Top Rack Horizontal Bar */}
      <line
        x1="10"
        y1="18"
        x2="54"
        y2="18"
        stroke="#0F5132"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Inter-tier horizontal frame separator 1 */}
      <line
        x1="10"
        y1="30"
        x2="54"
        y2="30"
        stroke="#0F5132"
        strokeWidth="2.5"
      />
      {/* Inter-tier horizontal frame separator 2 */}
      <line
        x1="10"
        y1="43"
        x2="54"
        y2="43"
        stroke="#0F5132"
        strokeWidth="2.5"
      />
      {/* Side Locking Clip Notches */}
      <rect x="8" y="27" width="3" height="6" rx="1.5" fill="#0F5132" />
      <rect x="53" y="27" width="3" height="6" rx="1.5" fill="#0F5132" />
      <rect x="8" y="40" width="3" height="6" rx="1.5" fill="#0F5132" />
      <rect x="53" y="40" width="3" height="6" rx="1.5" fill="#0F5132" />
    </svg>
  );

  if (!withBadge) return mark;

  return (
    <div
      style={{ width: size, height: size }}
      className="inline-flex items-center justify-center rounded-xl bg-[#ECFDF3] border border-[#A7F3D0]/60 shadow-sm p-1.5 shrink-0"
    >
      <div className="w-full h-full flex items-center justify-center">
        {mark}
      </div>
    </div>
  );
}

export function MessKhataLogo({
  size = "md",
  variant = "full",
  withBadge = false,
  className,
  badgeClassName,
}: MessKhataLogoProps) {
  // Sizing map
  const markSizeMap = {
    sm: 28,
    md: 36,
    lg: 44,
    xl: 56,
  };

  const textStyleMap = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
    xl: "text-3xl",
  };

  const markSize = markSizeMap[size];

  if (variant === "mark") {
    return (
      <MessKhataMark
        size={markSize}
        withBadge={withBadge}
        className={badgeClassName || className}
      />
    );
  }

  if (variant === "stacked") {
    return (
      <div className={cn("inline-flex flex-col items-center gap-1.5", className)}>
        <MessKhataMark size={markSize * 1.2} withBadge={withBadge} />
        <span
          className={cn(
            "font-extrabold tracking-[-0.02em] leading-none",
            textStyleMap[size]
          )}
        >
          <span className="text-[#0F5132]">Mess</span>
          <span className="text-[#B45309]">Khata</span>
        </span>
      </div>
    );
  }

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <MessKhataMark size={markSize} withBadge={withBadge} />
      <span
        className={cn(
          "font-extrabold tracking-[-0.02em] leading-none",
          textStyleMap[size]
        )}
      >
        <span className="text-[#0F5132]">Mess</span>
        <span className="text-[#B45309]">Khata</span>
      </span>
    </div>
  );
}
