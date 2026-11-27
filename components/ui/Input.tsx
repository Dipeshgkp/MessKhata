import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isMono?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      isMono = false,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-semibold text-[#344054] select-none"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 flex items-center pointer-events-none text-[#667085]">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={cn(
              "w-full h-11 rounded-lg border bg-white px-3.5 text-sm text-[#101828] placeholder-[#98A2B3] transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:bg-[#F9FAFB] disabled:text-[#98A2B3] disabled:cursor-not-allowed shadow-[0_1px_2px_rgba(16,24,40,0.05)]",
              isMono && "font-numeric tracking-wider",
              leftIcon ? "pl-10" : "pl-3.5",
              rightIcon ? "pr-10" : "pr-3.5",
              error
                ? "border-[#FDA29B] focus:border-[#B42318] focus:ring-[#FDA29B]"
                : "border-[#D0D5DD] hover:border-[#98A2B3] focus:border-[#0F5132] focus:ring-[#ECFDF3]",
              className
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3.5 flex items-center text-[#667085]">
              {rightIcon}
            </div>
          )}
        </div>
        {error && (
          <p className="text-xs text-[#B42318] font-medium leading-normal mt-0.5">
            {error}
          </p>
        )}
        {!error && hint && (
          <p className="text-xs text-[#667085] leading-normal mt-0.5">{hint}</p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";
