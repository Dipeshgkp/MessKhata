"use client";

import React, { useState } from "react";
import { UserPlus, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatPaise, rupeesToPaise } from "@/lib/domain/currency";

interface WalkInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddWalkIn: (guest: {
    name: string;
    portion: "HALF" | "FULL" | "CUSTOM";
    pricePaise: number;
    paymentMode: "cash" | "upi";
  }) => void;
  defaultFullPricePaise?: number;
  defaultHalfPricePaise?: number;
}

export function WalkInModal({
  isOpen,
  onClose,
  onAddWalkIn,
  defaultFullPricePaise = 8000,
  defaultHalfPricePaise = 6000,
}: WalkInModalProps) {
  const [guestName, setGuestName] = useState("");
  const [portion, setPortion] = useState<"HALF" | "FULL">("FULL");
  const [customPriceRupees, setCustomPriceRupees] = useState("80");
  const [paymentMode, setPaymentMode] = useState<"cash" | "upi">("upi");

  const handlePortionChange = (newPortion: "HALF" | "FULL") => {
    setPortion(newPortion);
    setCustomPriceRupees(newPortion === "FULL" ? "80" : "60");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalPricePaise = rupeesToPaise(customPriceRupees);
    onAddWalkIn({
      name: guestName.trim() || `Walk-in Guest (${portion === "FULL" ? "Full" : "Half"})`,
      portion,
      pricePaise: finalPricePaise,
      paymentMode,
    });
    setGuestName("");
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Add Walk-in Guest"
      description="Record an immediate guest or walk-in plate without recurring membership."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Guest Name / Note (Optional)"
          placeholder="e.g. Cash Guest / Walk-in Friend"
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          autoFocus
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handlePortionChange("HALF")}
            className={`p-3 rounded-lg border text-left transition-all ${
              portion === "HALF"
                ? "bg-[#ECFDF3] border-[#0F5132] text-[#0F5132] ring-1 ring-[#0F5132]"
                : "bg-white border-[#D0D5DD] text-[#475467]"
            }`}
          >
            <span className="text-xs font-bold block">Half Diet</span>
            <span className="text-sm font-black font-numeric text-[#0F5132]">
              {formatPaise(defaultHalfPricePaise)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handlePortionChange("FULL")}
            className={`p-3 rounded-lg border text-left transition-all ${
              portion === "FULL"
                ? "bg-[#ECFDF3] border-[#0F5132] text-[#0F5132] ring-1 ring-[#0F5132]"
                : "bg-white border-[#D0D5DD] text-[#475467]"
            }`}
          >
            <span className="text-xs font-bold block">Full Diet</span>
            <span className="text-sm font-black font-numeric text-[#0F5132]">
              {formatPaise(defaultFullPricePaise)}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Rate Charged (₹)"
            value={customPriceRupees}
            onChange={(e) => setCustomPriceRupees(e.target.value)}
            leftIcon={<span className="font-bold text-xs">₹</span>}
            isMono
            required
          />

          <Select
            label="Payment Mode"
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value as any)}
            className="appearance-none pr-10"
            options={[
              { value: "upi", label: "UPI (PhonePe / GPay)" },
              { value: "cash", label: "Cash Handover" },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="lg">
            Record Plate
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
