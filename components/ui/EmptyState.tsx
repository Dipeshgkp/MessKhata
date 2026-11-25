import React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "card-surface flex flex-col items-center justify-center p-8 sm:p-12 text-center",
        className
      )}
    >
      <div className="w-12 h-12 rounded-xl bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] mb-3.5 shadow-sm">
        {icon}
      </div>
      <h3 className="text-base sm:text-lg font-bold text-[#101828] mb-1">
        {title}
      </h3>
      <p className="text-xs sm:text-sm text-[#475467] max-w-sm leading-relaxed mb-5">
        {description}
      </p>
      {actionLabel && (
        <Button variant="primary" size="md" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
