"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Printer,
  ArrowLeft,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  UtensilsCrossed,
  Sparkles,
} from "lucide-react";
import { MessKhataLogo, MessKhataMark } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { resolveOwnerMess } from "@/lib/domain/authGuards";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import QRCode from "qrcode";

export default function StandeePrintPage() {
  const router = useRouter();
  const printRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();

  const [messData, setMessData] = useState({
    name: "My Mess",
    joinCode: "",
    address: "",
    slug: "",
  });
  const [origin, setOrigin] = useState("https://messkhata.in");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then((ctx) => {
      if (!ctx) return;
      const m = ctx.activeMess as any;
      setMessData({
        name: m.name || "My Mess",
        joinCode: m.join_code || m.joinCode || "MESS01",
        address: m.address || "Counter Standee",
        slug: m.slug || (m.join_code || m.joinCode || "").toLowerCase() || "join",
      });
    });
  }, [router]);

  const messName = messData.name;
  const joinCode = messData.joinCode;
  const address = messData.address;
  const joinUrl = `${origin}/join/${messData.slug || messData.joinCode}`;

  useEffect(() => {
    if (joinUrl) {
      QRCode.toDataURL(joinUrl, {
        width: 300,
        margin: 1,
        color: {
          dark: "#0F5132",
          light: "#FFFFFF",
        },
      })
        .then(setQrDataUrl)
        .catch((err) => console.warn("QR generation error:", err));
    }
  }, [joinUrl]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased">
      {/* Print Controls Header (Hidden during physical print) */}
      <header className="print:hidden sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link
            href="/owner/kitchen"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#344054] hover:text-[#101828] min-h-[44px] px-2 select-none"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("back")}
          </Link>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrint}
              leftIcon={<Printer className="w-4 h-4" />}
              className="text-xs min-h-[44px] px-3.5 select-none"
            >
              {t("printStandee")}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Printable Standee Canvas */}
      <main className="flex-1 max-w-xl mx-auto w-full p-2 sm:p-6 md:p-8 flex items-center justify-center">
        <div
          ref={printRef}
          className="w-full max-w-sm sm:max-w-xl bg-white border-2 border-[#0F5132] rounded-3xl p-4 sm:p-8 md:p-10 shadow-xl print:shadow-none print:border-4 print:border-[#0F5132] text-center space-y-5 sm:space-y-6"
        >
          {/* Top Brand Banner */}
          <div className="flex justify-center mb-2">
            <MessKhataLogo size="md" withBadge />
          </div>

          <div className="space-y-1">
            <h1 className="text-xl sm:text-3xl font-black text-[#101828] tracking-tight">
              {messName}
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] max-w-md mx-auto">
              {address}
            </p>
          </div>

          {/* Scannable High-Contrast QR Code Card */}
          <div className="p-3 sm:p-6 bg-gradient-to-b from-[#ECFDF3] to-white rounded-2xl border-2 border-[#A7F3D0] inline-block mx-auto shadow-inner max-w-full">
            <div className="w-44 h-44 xs:w-56 xs:h-56 sm:w-64 sm:h-64 bg-white p-2.5 sm:p-3 rounded-xl border border-[#D0D5DD] flex items-center justify-center mx-auto relative shadow-sm">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Scan to join ${messName}`}
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-[#0F5132]">
                  <div className="w-8 h-8 border-2 border-[#0F5132] border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-semibold">Generating QR Code...</span>
                </div>
              )}
            </div>

            <p className="text-[11px] sm:text-xs font-bold text-[#0F5132] mt-2.5 sm:mt-3 uppercase tracking-wider">
              Scan with Phone Camera or Google Lens
            </p>
          </div>

          {/* 6-Character Join Code Block */}
          <div className="space-y-1">
            <span className="text-xs font-bold text-[#667085] uppercase tracking-wider block">
              Or Enter Mess Code on MessKhata.in
            </span>
            <div className="inline-block bg-[#0F5132] text-white px-6 py-2 rounded-2xl shadow-md">
              <span className="text-3xl sm:text-4xl font-black font-numeric tracking-widest">
                {joinCode}
              </span>
            </div>
            <p className="text-xs text-[#475467] font-mono pt-1 break-all max-w-sm mx-auto">
              {joinUrl}
            </p>
          </div>

          {/* Value Props Strip */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E4E7EC] text-left">
            <div className="p-2.5 rounded-xl bg-[#F9FAFB] border border-[#E4E7EC]">
              <span className="text-xs font-bold text-[#101828] block">1-Tap Skip</span>
              <span className="text-[10px] text-[#667085]">Skip dinner before 5:30 PM for ₹0 charge</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F9FAFB] border border-[#E4E7EC]">
              <span className="text-xs font-bold text-[#101828] block">Live Khata</span>
              <span className="text-[10px] text-[#667085]">Transparent passbook ledger of every plate</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F9FAFB] border border-[#E4E7EC]">
              <span className="text-xs font-bold text-[#101828] block">Daily Menu</span>
              <span className="text-[10px] text-[#667085]">Know today&apos;s sabzi, dal &amp; specials</span>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-2 text-center text-[10px] text-[#98A2B3]">
            Powered by MessKhata • Digital Khata &amp; Operations for Indian Tiffin Services
          </div>
        </div>
      </main>
    </div>
  );
}
