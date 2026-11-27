"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function BottomSheet({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
}: BottomSheetProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent body scrolling when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 portal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ zIndex: 99999 }}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0C111D]/60 backdrop-blur-[2px] transition-opacity animate-in fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet on Mobile / Modal on Desktop */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative portal-dialog w-full max-w-[calc(100vw-24px)] sm:max-w-lg bg-white rounded-t-2xl sm:rounded-xl shadow-2xl border border-[#E4E7EC] overflow-hidden animate-in slide-in-from-bottom-6 sm:slide-in-from-bottom-2 duration-200 text-left max-h-[85vh] flex flex-col mx-auto",
          className
        )}
        style={{ zIndex: 100000 }}
      >
        {/* Mobile Drag Indicator Handle */}
        <div className="flex sm:hidden justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1.5 bg-[#D0D5DD] rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between p-4 sm:p-5 border-b border-[#F2F4F7] shrink-0 sticky top-0 bg-white z-10">
          <div>
            {title && (
              <h3 className="text-base sm:text-lg font-bold text-[#101828] leading-snug">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-xs sm:text-sm text-[#475467] mt-0.5 leading-normal">
                {description}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#667085] hover:text-[#101828] hover:bg-[#F2F4F7] rounded-lg transition-colors -mr-1 shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body with safe-area padding */}
        <div className="p-4 sm:p-5 max-h-[calc(85vh-80px)] overflow-y-auto safe-bottom flex-1">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
