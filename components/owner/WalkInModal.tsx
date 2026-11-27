"use client";

import React, { useState } from "react";
import { UserPlus, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatPaise, rupeesToPaise } from "@/lib/domain/currency";
import { useLanguage } from "@/components/providers/LanguageProvider";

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
  const { t, language } = useLanguage();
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
      name: guestName.trim() || `${t("walkInGuest")} (${portion === "FULL" ? t("fullDiet") : t("halfDiet")})`,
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
      title={t("addWalkIn")}
      description={
        language === "hi"
          ? "बिना सदस्यता वाले अतिथि या ग्राहक का तुरंत खाना दर्ज करें।"
          : language === "mr"
          ? "सभासदत्व नसलेल्या पाहुण्याचे त्वरित जेवण नोंदवा."
          : "Record an immediate guest or walk-in plate without recurring membership."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={
            language === "hi"
              ? "अतिथि का नाम / विवरण (वैकल्पिक)"
              : language === "mr"
              ? "पाहुण्याचे नाव / टीप (ऐच्छिक)"
              : "Guest Name / Note (Optional)"
          }
          placeholder={
            language === "hi"
              ? "उदा. नकद अतिथि / मित्र"
              : language === "mr"
              ? "उदा. रोख पाहुणा / मित्र"
              : "e.g. Cash Guest / Walk-in Friend"
          }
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
            <span className="text-xs font-bold block">{t("halfDiet")}</span>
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
            <span className="text-xs font-bold block">{t("fullDiet")}</span>
            <span className="text-sm font-black font-numeric text-[#0F5132]">
              {formatPaise(defaultFullPricePaise)}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label={
              language === "hi"
                ? "शुल्क दर (₹)"
                : language === "mr"
                ? "आकारलेला दर (₹)"
                : "Rate Charged (₹)"
            }
            value={customPriceRupees}
            onChange={(e) => setCustomPriceRupees(e.target.value)}
            leftIcon={<span className="font-bold text-xs">₹</span>}
            isMono
            required
          />

          <Select
            label={t("paymentMode")}
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value as any)}
            className="appearance-none pr-10"
            options={[
              { value: "upi", label: "UPI" },
              {
                value: "cash",
                label: language === "hi" ? "नकद" : language === "mr" ? "रोख" : "Cash",
              },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>
            {language === "hi" ? "रद्द करें" : language === "mr" ? "रद्द करा" : "Cancel"}
          </Button>
          <Button type="submit" variant="primary" size="lg">
            {t("addWalkIn")}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
