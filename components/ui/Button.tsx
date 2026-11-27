import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "secondary"
    | "amber"
    | "danger"
    | "ghost"
    | "outline-emerald";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none active:scale-[0.98] duration-100 leading-normal";

    const variantStyles = {
      primary:
        "bg-[#0F5132] text-white hover:bg-[#0B3D26] active:bg-[#082C1B] focus-visible:ring-[#0F5132] shadow-sm",
      secondary:
        "bg-white text-[#101828] border border-[#E4E7EC] hover:bg-[#F9FAFB] active:bg-[#F2F4F7] focus-visible:ring-[#D0D5DD] shadow-[0_1px_2px_rgba(16,24,40,0.05)]",
      amber:
        "bg-[#B45309] text-white hover:bg-[#92400E] active:bg-[#78350F] focus-visible:ring-[#B45309] shadow-sm",
      danger:
        "bg-[#B42318] text-white hover:bg-[#912018] active:bg-[#7A1C15] focus-visible:ring-[#B42318] shadow-sm",
      ghost:
        "text-[#344054] hover:bg-[#F2F4F7] active:bg-[#EAECF0] focus-visible:ring-[#D0D5DD]",
      "outline-emerald":
        "bg-transparent text-[#0F5132] border border-[#0F5132] hover:bg-[#ECFDF3] active:bg-[#D1FADF] focus-visible:ring-[#0F5132]",
    };

    const sizeStyles = {
      sm: "min-h-[38px] py-1.5 px-3 text-xs gap-1.5",
      md: "min-h-[44px] py-2 px-4 text-sm gap-2",
      lg: "min-h-[48px] py-2.5 px-6 text-base gap-2.5", // Mobile 48px touch target
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0 text-current" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);
Button.displayName = "Button";
