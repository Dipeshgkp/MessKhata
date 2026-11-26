"use client";

import React, { useRef } from "react";
import Link from "next/link";
import {
  Printer,
  Copy,
  Check,
  Download,
  Share2,
  Sparkles,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { MessKhataLogo, MessKhataMark } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";

interface QrStandeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  messName: string;
  slug: string;
  joinCode: string;
  address?: string;
  phone?: string;
}

export function QrStandeeModal({
  isOpen,
  onClose,
  messName,
  slug,
  joinCode,
  address,
  phone,
}: QrStandeeModalProps) {
  const [copied, setCopied] = React.useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const joinUrl = typeof window !== "undefined"
    ? `${window.location.origin}/join/${slug || (joinCode ? `?code=${joinCode}` : "")}`
    : `https://messkhata.in/join/${slug || (joinCode ? `?code=${joinCode}` : "")}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(joinUrl);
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
      title="Printable Mess QR Standee"
      description="Place on dining tables or cash counter so hostel students can scan & join in 5 seconds."
      className="max-w-xl"
    >
      <div className="space-y-5 text-center">
        {/* Printable Standee Sheet */}
        <div
          ref={printRef}
          className="print-standee p-6 sm:p-8 bg-white border-2 border-dashed border-[#0F5132]/40 rounded-2xl shadow-sm text-center relative overflow-hidden"
        >
          {/* Brand Top Header */}
          <div className="flex items-center justify-center gap-2 mb-3">
            <MessKhataMark size={36} withBadge />
            <span className="font-extrabold text-lg text-[#0F5132]">
              Mess<span className="text-[#B45309]">Khata</span>
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-[#101828] tracking-tight">
            Scan to Join {messName}
          </h2>

          <p className="text-xs text-[#475467] max-w-xs mx-auto mt-1 mb-5">
            {address || "Near Campus Gate, Pune"}
          </p>

          {/* High-Contrast SVG QR Code Representation */}
          <div className="mx-auto w-48 h-48 sm:w-56 sm:h-56 p-3 bg-white border-4 border-[#0F5132] rounded-2xl shadow-md flex items-center justify-center relative">
            <svg
              className="w-full h-full text-[#101828]"
              viewBox="0 0 100 100"
              fill="currentColor"
            >
              {/* Pattern corners */}
              <rect x="5" y="5" width="28" height="28" rx="4" fill="#0F5132" />
              <rect x="9" y="9" width="20" height="20" rx="2" fill="white" />
              <rect x="13" y="13" width="12" height="12" rx="2" fill="#0F5132" />

              <rect x="67" y="5" width="28" height="28" rx="4" fill="#0F5132" />
              <rect x="71" y="9" width="20" height="20" rx="2" fill="white" />
              <rect x="75" y="13" width="12" height="12" rx="2" fill="#0F5132" />

              <rect x="5" y="67" width="28" height="28" rx="4" fill="#0F5132" />
              <rect x="9" y="71" width="20" height="20" rx="2" fill="white" />
              <rect x="13" y="75" width="12" height="12" rx="2" fill="#0F5132" />

              {/* Data Blocks */}
              <rect x="38" y="8" width="6" height="6" fill="#101828" />
              <rect x="48" y="14" width="6" height="6" fill="#101828" />
              <rect x="56" y="8" width="6" height="6" fill="#101828" />
              <rect x="38" y="24" width="6" height="6" fill="#101828" />
              <rect x="48" y="24" width="6" height="6" fill="#101828" />
              <rect x="56" y="24" width="6" height="6" fill="#101828" />

              <rect x="8" y="38" width="6" height="6" fill="#101828" />
              <rect x="18" y="38" width="6" height="6" fill="#101828" />
              <rect x="28" y="38" width="6" height="6" fill="#101828" />
              <rect x="38" y="38" width="6" height="6" fill="#101828" />
              <rect x="48" y="38" width="6" height="6" fill="#101828" />
              <rect x="58" y="38" width="6" height="6" fill="#101828" />
              <rect x="68" y="38" width="6" height="6" fill="#101828" />
              <rect x="78" y="38" width="6" height="6" fill="#101828" />
              <rect x="88" y="38" width="6" height="6" fill="#101828" />

              <rect x="38" y="48" width="6" height="6" fill="#101828" />
              <rect x="48" y="48" width="6" height="6" fill="#B45309" />
              <rect x="58" y="48" width="6" height="6" fill="#101828" />

              <rect x="8" y="58" width="6" height="6" fill="#101828" />
              <rect x="22" y="58" width="6" height="6" fill="#101828" />
              <rect x="38" y="58" width="6" height="6" fill="#101828" />
              <rect x="48" y="58" width="6" height="6" fill="#101828" />
              <rect x="68" y="58" width="6" height="6" fill="#101828" />
              <rect x="82" y="58" width="6" height="6" fill="#101828" />

              <rect x="38" y="68" width="6" height="6" fill="#101828" />
              <rect x="48" y="68" width="6" height="6" fill="#101828" />
              <rect x="58" y="68" width="6" height="6" fill="#101828" />
              <rect x="74" y="68" width="6" height="6" fill="#101828" />
              <rect x="86" y="68" width="6" height="6" fill="#101828" />

              <rect x="38" y="80" width="6" height="6" fill="#101828" />
              <rect x="54" y="80" width="6" height="6" fill="#101828" />
              <rect x="68" y="80" width="6" height="6" fill="#101828" />
              <rect x="82" y="80" width="6" height="6" fill="#101828" />
            </svg>

            {/* Center Logo Badge */}
            <div className="absolute inset-0 m-auto w-12 h-12 bg-white rounded-xl shadow-md border border-[#0F5132]/30 flex items-center justify-center">
              <MessKhataMark size={28} />
            </div>
          </div>

          {/* Join Code Highlight Box */}
          <div className="mt-5 p-3.5 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl inline-block max-w-xs mx-auto">
            <span className="text-[11px] font-semibold text-[#0F5132] uppercase tracking-wider block">
              Or Enter 6-Char Mess Code
            </span>
            <span className="text-2xl font-black font-numeric text-[#0F5132] tracking-widest mt-0.5 block">
              {joinCode || "------"}
            </span>
          </div>

          {/* How to use for students */}
          <div className="mt-5 pt-4 border-t border-[#E4E7EC] text-left text-xs text-[#475467] space-y-1.5 max-w-sm mx-auto">
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-[#0F5132] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <span>Open Camera or Paytm/GPay/PhonePe to scan.</span>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-[#0F5132] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <span>View today&apos;s menu &amp; mark meal skips before cutoff.</span>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-[#0F5132] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <span>Transparent monthly passbook bill on WhatsApp.</span>
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
          <Link href="/owner/standee" className="w-full sm:flex-1">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              leftIcon={<Printer className="w-4 h-4" />}
            >
              Print Standee (A4 Table Tent)
            </Button>
          </Link>

          <Button
            variant="secondary"
            size="lg"
            className="w-full sm:w-auto"
            onClick={handleCopyLink}
            leftIcon={
              copied ? (
                <Check className="w-4 h-4 text-[#0F5132]" />
              ) : (
                <Copy className="w-4 h-4" />
              )
            }
          >
            {copied ? "Link Copied!" : "Copy Join Link"}
          </Button>
        </div>

        <p className="text-[11px] text-[#667085]">
          Link: <span className="font-mono text-[#101828]">{joinUrl}</span>
        </p>
      </div>
    </BottomSheet>
  );
}
