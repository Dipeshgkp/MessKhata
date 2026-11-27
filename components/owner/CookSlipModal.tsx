"use client";

import React, { useState } from "react";
import {
  Printer,
  Copy,
  Check,
  Share2,
  ChefHat,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatWhatsAppCookSlip, KitchenHeadcountKPIs } from "@/lib/domain/kitchen";

interface CookSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  messName: string;
  dateStr: string;
  slotName: string;
  servingTime: string;
  cutoffTime: string;
  kpis: KitchenHeadcountKPIs;
  menuSummary?: string;
  isCutoffPassed?: boolean;
  specialPriceRupees?: number;
}

export function CookSlipModal({
  isOpen,
  onClose,
  messName,
  dateStr,
  slotName,
  servingTime,
  cutoffTime,
  kpis,
  menuSummary = "",
  isCutoffPassed = false,
  specialPriceRupees,
}: CookSlipModalProps) {
  const [copied, setCopied] = useState(false);
  const { language, t } = useLanguage();

  const formattedSlip = formatWhatsAppCookSlip({
    messName,
    dateStr,
    slotName,
    servingTime,
    cutoffTime,
    kpis,
    menuSummary,
    isCutoffPassed,
    language,
    specialPriceRupees,
  });

  const handleCopyWhatsApp = () => {
    navigator.clipboard.writeText(formattedSlip);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={t("cookSlip")}
      description={
        language === "hi"
          ? "रसोईए को व्हाट्सएप पर भेजें या खाना पकाने के स्थान पर चिपकाने के लिए प्रिंट करें।"
          : language === "mr"
          ? "स्वयंपाक्याला व्हॉट्सॲपवर पाठवा किंवा स्वयंपाकघरात लावण्यासाठी प्रिंट करा."
          : "Send to head cook on WhatsApp or print for the kitchen stove station."
      }
    >
      <div className="space-y-4 text-left">
        {/* Printable & Formatted Box */}
        <div className="p-4 rounded-xl border border-[#D0D5DD] bg-[#F9FAFB] font-mono text-xs text-[#101828] space-y-2 whitespace-pre-line leading-relaxed shadow-inner">
          {formattedSlip}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Button
            variant="primary"
            size="lg"
            className="flex-1"
            onClick={handleCopyWhatsApp}
            leftIcon={
              copied ? (
                <Check className="w-4 h-4 text-white" />
              ) : (
                <Copy className="w-4 h-4" />
              )
            }
          >
            {copied
              ? (language === "hi" ? "कॉपी हो गया!" : language === "mr" ? "कॉपी झाले!" : "Copied for WhatsApp!")
              : (language === "hi" ? "व्हाट्सएप के लिए कॉपी करें" : language === "mr" ? "व्हॉट्सॲपसाठी कॉपी करा" : "Copy for WhatsApp")}
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={handlePrint}
            leftIcon={<Printer className="w-4 h-4" />}
          >
            {language === "hi" ? "पर्ची प्रिंट करें" : language === "mr" ? "चिठ्ठी प्रिंट करा" : "Print Slip"}
          </Button>
        </div>

        <p className="text-[11px] text-[#667085] text-center">
          {language === "hi"
            ? "यह प्रारूप व्हाट्सएप ग्रुप में सीधे भेजने के लिए तैयार किया गया है।"
            : language === "mr"
            ? "हे प्रारूप व्हॉट्सॲप ग्रुपवर थेट पाठवण्यासाठी तयार केले आहे."
            : "Format is optimized for instant pasting into kitchen WhatsApp groups."}
        </p>
      </div>
    </BottomSheet>
  );
}
