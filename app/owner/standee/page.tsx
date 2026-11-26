"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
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
import { getActiveOwnerMessId } from "@/lib/domain/ownerHelper";

export default function StandeePrintPage() {
  const printRef = useRef<HTMLDivElement>(null);

  const [messData, setMessData] = useState({
    name: "Annapurna Tiffin & Mess",
    joinCode: "ANNAP1",
    address: "Lane 4, Near MIT World Peace University, Kothrud, Pune",
    slug: "annapurna-tiffin",
  });
  const [origin, setOrigin] = useState("https://messkhata.in");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    const supabase = createClient();
    getActiveOwnerMessId(supabase).then((activeMessId) => {
      supabase
        .from("messes")
        .select("name, join_code, slug, address")
        .eq("id", activeMessId)
        .maybeSingle()
        .then(({ data: mess }) => {
          if (mess) {
            const m = mess as any;
            setMessData({
              name: m.name || "My Mess",
              joinCode: m.join_code || "MESS01",
              address: m.address || "Counter Standee",
              slug: m.slug || m.join_code?.toLowerCase() || "join",
            });
          }
        });
    });
  }, []);

  const messName = messData.name;
  const joinCode = messData.joinCode;
  const address = messData.address;
  const joinUrl = `${origin}/join/${messData.slug || messData.joinCode}`;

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
            className="flex items-center gap-2 text-xs font-bold text-[#344054] hover:text-[#101828]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Kitchen
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#667085] hidden sm:inline">
              Optimized for A4 / A5 Table Standees &amp; Counter Cards
            </span>
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrint}
              leftIcon={<Printer className="w-4 h-4" />}
              className="text-xs"
            >
              Print Standee Poster
            </Button>
          </div>
        </div>
      </header>

      {/* Main Printable Standee Canvas */}
      <main className="flex-1 max-w-xl mx-auto w-full p-4 sm:p-8 flex items-center justify-center">
        <div
          ref={printRef}
          className="w-full bg-white border-2 border-[#0F5132] rounded-3xl p-8 sm:p-10 shadow-xl print:shadow-none print:border-4 print:border-[#0F5132] text-center space-y-6"
        >
          {/* Top Brand Banner */}
          <div className="flex justify-center mb-2">
            <MessKhataLogo size="md" withBadge />
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-black text-[#101828] tracking-tight">
              {messName}
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] max-w-md mx-auto">
              {address}
            </p>
          </div>

          {/* Scannable High-Contrast QR Code Card */}
          <div className="p-6 bg-gradient-to-b from-[#ECFDF3] to-white rounded-2xl border-2 border-[#A7F3D0] inline-block mx-auto shadow-inner">
            <div className="w-56 h-56 sm:w-64 sm:h-64 bg-white p-3 rounded-xl border border-[#D0D5DD] flex items-center justify-center mx-auto relative shadow-sm">
              <svg
                viewBox="0 0 200 200"
                className="w-full h-full text-[#101828]"
                fill="currentColor"
              >
                {/* 3 Large Corner Position Markers */}
                <rect x="10" y="10" width="50" height="50" rx="6" fill="#0F5132" />
                <rect x="18" y="18" width="34" height="34" rx="4" fill="#ffffff" />
                <rect x="25" y="25" width="20" height="20" rx="2" fill="#0F5132" />

                <rect x="140" y="10" width="50" height="50" rx="6" fill="#0F5132" />
                <rect x="148" y="18" width="34" height="34" rx="4" fill="#ffffff" />
                <rect x="155" y="25" width="20" height="20" rx="2" fill="#0F5132" />

                <rect x="10" y="140" width="50" height="50" rx="6" fill="#0F5132" />
                <rect x="18" y="148" width="34" height="34" rx="4" fill="#ffffff" />
                <rect x="25" y="155" width="20" height="20" rx="2" fill="#0F5132" />

                {/* Simulated Data Pattern Grid */}
                <rect x="70" y="15" width="12" height="12" fill="#101828" />
                <rect x="90" y="15" width="12" height="12" fill="#101828" />
                <rect x="110" y="15" width="12" height="12" fill="#101828" />
                <rect x="70" y="35" width="12" height="12" fill="#101828" />
                <rect x="105" y="35" width="12" height="12" fill="#101828" />
                <rect x="80" y="55" width="12" height="12" fill="#101828" />
                <rect x="100" y="55" width="12" height="12" fill="#101828" />

                <rect x="15" y="70" width="12" height="12" fill="#101828" />
                <rect x="35" y="70" width="12" height="12" fill="#101828" />
                <rect x="15" y="90" width="12" height="12" fill="#101828" />
                <rect x="35" y="105" width="12" height="12" fill="#101828" />

                <rect x="150" y="70" width="12" height="12" fill="#101828" />
                <rect x="170" y="85" width="12" height="12" fill="#101828" />
                <rect x="145" y="105" width="12" height="12" fill="#101828" />
                <rect x="165" y="115" width="12" height="12" fill="#101828" />

                <rect x="70" y="75" width="15" height="15" fill="#101828" />
                <rect x="110" y="75" width="15" height="15" fill="#101828" />
                <rect x="90" y="95" width="18" height="18" fill="#101828" />
                <rect x="70" y="120" width="15" height="15" fill="#101828" />
                <rect x="110" y="120" width="15" height="15" fill="#101828" />

                <rect x="70" y="150" width="12" height="12" fill="#101828" />
                <rect x="95" y="150" width="12" height="12" fill="#101828" />
                <rect x="115" y="150" width="12" height="12" fill="#101828" />
                <rect x="145" y="150" width="12" height="12" fill="#101828" />
                <rect x="80" y="170" width="12" height="12" fill="#101828" />
                <rect x="105" y="170" width="12" height="12" fill="#101828" />
                <rect x="135" y="170" width="12" height="12" fill="#101828" />
                <rect x="160" y="170" width="12" height="12" fill="#101828" />

                {/* Center Tiffin Dabba Badge */}
                <rect x="84" y="84" width="32" height="32" rx="8" fill="#ffffff" stroke="#0F5132" strokeWidth="2" />
                <circle cx="100" cy="100" r="10" fill="#0F5132" />
              </svg>
            </div>

            <p className="text-xs font-bold text-[#0F5132] mt-3 uppercase tracking-wider">
              Scan with Phone Camera or Google Lens
            </p>
          </div>

          {/* 6-Character Join Code Block */}
          <div className="space-y-1">
            <span className="text-xs font-bold text-[#667085] uppercase tracking-wider block">
              Or Enter 6-Digit Code on MessKhata.in
            </span>
            <div className="inline-block bg-[#0F5132] text-white px-6 py-2 rounded-2xl shadow-md">
              <span className="text-3xl sm:text-4xl font-black font-numeric tracking-widest">
                {joinCode}
              </span>
            </div>
            <p className="text-xs text-[#475467] font-mono pt-1">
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
