import React from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "success" | "warning" | "danger" | "info";
  title?: string;
  onDismiss?: () => void;
}

export function Alert({
  variant = "info",
  title,
  children,
  onDismiss,
  className,
  ...props
}: AlertProps) {
  const variantMap = {
    success: {
      bg: "bg-[#ECFDF3] border-[#A7F3D0] text-[#027A48]",
      icon: <CheckCircle2 className="w-5 h-5 text-[#0F5132] shrink-0" />,
      titleColor: "text-[#0F5132]",
      textColor: "text-[#065F46]",
    },
    warning: {
      bg: "bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]",
      icon: <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0" />,
      titleColor: "text-[#92400E]",
      textColor: "text-[#78350F]",
    },
    danger: {
      bg: "bg-[#FEF3F2] border-[#FECDCA] text-[#B42318]",
      icon: <AlertCircle className="w-5 h-5 text-[#B42318] shrink-0" />,
      titleColor: "text-[#B42318]",
      textColor: "text-[#912018]",
    },
    info: {
      bg: "bg-[#EFF8FF] border-[#B2DDFF] text-[#175CD3]",
      icon: <Info className="w-5 h-5 text-[#175CD3] shrink-0" />,
      titleColor: "text-[#1E40AF]",
      textColor: "text-[#1E3A8A]",
    },
  };

  const current = variantMap[variant];

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 p-3.5 sm:p-4 rounded-xl border text-sm transition-all",
        current.bg,
        className
      )}
      {...props}
    >
      <div className="pt-0.5">{current.icon}</div>
      <div className="flex-1 text-left">
        {title && (
          <h4 className={cn("font-semibold leading-tight mb-0.5", current.titleColor)}>
            {title}
          </h4>
        )}
        <div className={cn("text-xs sm:text-sm leading-relaxed", current.textColor)}>
          {children}
        </div>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="p-1 -mr-1 -mt-1 text-current opacity-70 hover:opacity-100 rounded-md transition-opacity"
          aria-label="Dismiss alert"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
