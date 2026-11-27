import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options?: { value: string; label: string }[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, children, id, ...props }, ref) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label
            htmlFor={selectId}
            className="text-xs font-semibold text-[#344054] select-none"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            style={{
              WebkitAppearance: "none",
              MozAppearance: "none",
              appearance: "none",
              backgroundImage: "none",
              ...props.style,
            }}
            className={cn(
              "w-full h-11 appearance-none [appearance:none] [-webkit-appearance:none] [-moz-appearance:none] bg-none [&::-ms-expand]:hidden rounded-lg border border-[#D0D5DD] bg-white px-3.5 pr-10 text-sm text-[#101828] transition-colors focus:border-[#0F5132] focus:outline-none focus:ring-2 focus:ring-[#ECFDF3] disabled:bg-[#F9FAFB] disabled:text-[#98A2B3] shadow-[0_1px_2px_rgba(16,24,40,0.05)] cursor-pointer",
              error && "border-[#FDA29B] focus:border-[#B42318] focus:ring-[#FDA29B]",
              className
            )}
            {...props}
          >
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#667085]">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
        {error && (
          <p className="text-xs text-[#B42318] font-medium leading-normal mt-0.5">
            {error}
          </p>
        )}
      </div>
    );
  }
);
Select.displayName = "Select";
