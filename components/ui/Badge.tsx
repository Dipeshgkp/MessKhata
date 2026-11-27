import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "emerald" | "amber" | "danger" | "neutral" | "blue";
  size?: "sm" | "md";
  dot?: boolean;
}

export function Badge({
  className,
  variant = "neutral",
  size = "md",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  const variantStyles = {
    emerald: "bg-[#ECFDF3] text-[#0F5132] border-[#A7F3D0]",
    amber: "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]",
    danger: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
    neutral: "bg-[#F2F4F7] text-[#344054] border-[#EAECF0]",
    blue: "bg-[#EFF8FF] text-[#175CD3] border-[#B2DDFF]",
  };

  const dotColorStyles = {
    emerald: "bg-[#0F5132]",
    amber: "bg-[#B45309]",
    danger: "bg-[#B42318]",
    neutral: "bg-[#667085]",
    blue: "bg-[#175CD3]",
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-[11px] gap-1",
    md: "px-2.5 py-1 text-xs gap-1.5",
  };

  return (
    <span
      suppressHydrationWarning
      className={cn(
        "inline-flex items-center font-semibold rounded-full border leading-normal select-none",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn("w-1.5 h-1.5 rounded-full shrink-0", dotColorStyles[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
