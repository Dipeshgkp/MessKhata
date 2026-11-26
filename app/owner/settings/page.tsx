"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  Building2,
  CalendarDays,
  IndianRupee,
  Clock,
  Layers,
  QrCode,
  CalendarOff,
  Edit2,
  CheckCircle2,
  Share2,
  Copy,
  Check,
  ShieldCheck,
  ArrowRight,
  Sliders,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { QrStandeeModal } from "@/components/owner/QrStandeeModal";
import { formatPaise } from "@/lib/domain/currency";
import { updateMessSettingsAction } from "@/app/actions/ownerActions";
import { getActiveOwnerMessId } from "@/lib/domain/ownerHelper";
import { Upload, Image as ImageIcon } from "lucide-react";

export default function OwnerSettingsPage() {
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveAlert, setSaveAlert] = useState(false);

  // Settings State
  const [messName, setMessName] = useState("Annapurna Tiffin & Mess");
  const [address, setAddress] = useState(
    "Lane 4, Near MIT World Peace University, Kothrud, Pune"
  );
  const [phone, setPhone] = useState("+91 98220 12345");
  const [joinCode, setJoinCode] = useState("ANNAP1");
  const [upiId, setUpiId] = useState("ramesh.patil@okaxis");
  const [upiQrUrl, setUpiQrUrl] = useState<string>("/icons/icon-512.png");
  const [isUploadingQr, setIsUploadingQr] = useState(false);
  const [walkInMode, setWalkInMode] = useState(true);
  const [allowPause, setAllowPause] = useState(true);

  const [activeMessId, setActiveMessId] = useState<string>("a1111111-1111-1111-1111-111111111111");

  useEffect(() => {
    const supabase = createClient();
    getActiveOwnerMessId(supabase).then((resolvedId) => {
      setActiveMessId(resolvedId);
      supabase
        .from("messes")
        .select("name, address, phone, join_code, upi_id, upi_qr_url, walk_in_mode, allow_pause")
        .eq("id", resolvedId)
        .single()
        .then(({ data }) => {
          if (data) {
            const m = data as any;
            if (m.name) setMessName(m.name);
            if (m.address) setAddress(m.address);
            if (m.phone) setPhone(m.phone);
            if (m.join_code) setJoinCode(m.join_code);
            if (m.upi_id) setUpiId(m.upi_id);
            if (m.upi_qr_url) setUpiQrUrl(m.upi_qr_url);
            if (typeof m.walk_in_mode === "boolean") setWalkInMode(m.walk_in_mode);
            if (typeof m.allow_pause === "boolean") setAllowPause(m.allow_pause);
          }
        });
    });
  }, []);

  const joinUrl = `https://messkhata.in/join/annapurna-tiffin`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingQr(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      setUpiQrUrl(event.target?.result as string);
      setIsUploadingQr(false);
      setSaveAlert(true);
      setTimeout(() => setSaveAlert(false), 3000);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async () => {
    await updateMessSettingsAction({
      messId: activeMessId,
      name: messName,
      phone: phone.replace(/\D/g, ""),
      address,
      upiId,
      upiQrUrl,
      walkInMode,
      allowPause,
    });
    setSaveAlert(true);
    setTimeout(() => setSaveAlert(false), 3000);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="hover:opacity-90">
              <MessKhataLogo size="sm" withBadge />
            </Link>
            <div className="h-4 w-[1px] bg-[#E4E7EC] hidden sm:block" />
            <span className="text-xs font-bold text-[#101828] hidden sm:inline-block">
              Owner Settings
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/owner/holidays">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<CalendarOff className="w-3.5 h-3.5 text-[#B45309]" />}
              >
                Holidays
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsQrModalOpen(true)}
              leftIcon={<QrCode className="w-3.5 h-3.5" />}
            >
              QR Standee
            </Button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 pb-20 space-y-6">
        {saveAlert && (
          <Alert variant="success" onDismiss={() => setSaveAlert(false)}>
            Mess configuration updated successfully. All changes are live for students.
          </Alert>
        )}

        {/* Page Title & Fast Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              Mess Configuration &amp; Settings
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
              Manage operating rules, portion prices, UPI QR code, and student cutoff enforcement.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/owner/setup">
              <Button variant="secondary" size="md" leftIcon={<Edit2 className="w-4 h-4" />}>
                Launch Setup Wizard
              </Button>
            </Link>
            <Button variant="primary" size="md" onClick={handleSaveSettings}>
              Save Changes
            </Button>
          </div>
        </div>

        {/* 1. Identity & Student Join Code Card */}
        <Card elevated className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101828]">Mess Profile</h2>
                <p className="text-xs text-[#667085]">
                  Public details shown to students in their app
                </p>
              </div>
            </div>
            <Badge variant="emerald" dot size="sm">
              Published &amp; Active
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Mess Name"
              value={messName}
              onChange={(e) => setMessName(e.target.value)}
            />
            <Input
              label="Contact Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <div className="sm:col-span-2">
              <Input
                label="Full Address / Campus Location"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>

          {/* Quick-Join Share Card */}
          <div className="p-4 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-[#0F5132] uppercase tracking-wider block">
                Your 6-Character Mess Code
              </span>
              <span className="text-2xl font-black font-numeric text-[#0F5132] tracking-widest mt-0.5 block">
                {joinCode}
              </span>
              <p className="text-xs text-[#065F46] mt-1">
                Link: <span className="font-mono">{joinUrl}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyLink}
                leftIcon={copied ? <Check className="w-3.5 h-3.5 text-[#0F5132]" /> : <Copy className="w-3.5 h-3.5" />}
              >
                {copied ? "Copied" : "Copy Link"}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsQrModalOpen(true)}
                leftIcon={<QrCode className="w-3.5 h-3.5" />}
              >
                QR Standee
              </Button>
            </div>
          </div>
        </Card>

        {/* 2. Meal Slots & Cutoffs */}
        <Card elevated className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101828]">
                  Meal Slots &amp; Cutoff Rules
                </h2>
                <p className="text-xs text-[#667085]">
                  Times when students can eat and deadline for skipping
                </p>
              </div>
            </div>
            <Link href="/owner/setup">
              <Button variant="ghost" size="sm" className="text-xs text-[#0F5132]">
                Edit in Wizard
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Lunch */}
            <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#101828]">Lunch Slot</span>
                <Badge variant="emerald" size="sm">
                  Active
                </Badge>
              </div>
              <p className="font-numeric text-[#475467]">
                Serving: <span className="font-bold text-[#101828]">12:30 PM - 02:30 PM</span>
              </p>
              <p className="font-numeric text-[#B45309] font-semibold">
                Skip Cutoff: 10:30 AM IST (2 hrs before)
              </p>
              <p className="text-[#667085]">Days: Monday – Sunday (All 7 Days)</p>
            </div>

            {/* Dinner */}
            <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#101828]">Dinner Slot</span>
                <Badge variant="emerald" size="sm">
                  Active
                </Badge>
              </div>
              <p className="font-numeric text-[#475467]">
                Serving: <span className="font-bold text-[#101828]">07:30 PM - 09:30 PM</span>
              </p>
              <p className="font-numeric text-[#B45309] font-semibold">
                Skip Cutoff: 05:30 PM IST (2 hrs before)
              </p>
              <p className="text-[#667085]">Days: Monday – Sunday (All 7 Days)</p>
            </div>
          </div>
        </Card>

        {/* 3. Portions & Pricing Overview */}
        <Card elevated className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                <IndianRupee className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101828]">
                  Portion Pricing (INR Paise)
                </h2>
                <p className="text-xs text-[#667085]">
                  Prices configured for regular and half thalis
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] text-center">
              <p className="text-xs font-bold text-[#475467]">Lunch Half Diet</p>
              <p className="text-lg font-black font-numeric text-[#0F5132] mt-1">
                {formatPaise(6000)}
              </p>
              <span className="text-[10px] text-[#667085]">6,000 paise</span>
            </div>

            <div className="p-3.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] text-center">
              <p className="text-xs font-bold text-[#475467]">Lunch Full Diet</p>
              <p className="text-lg font-black font-numeric text-[#0F5132] mt-1">
                {formatPaise(8000)}
              </p>
              <span className="text-[10px] text-[#667085]">Default (8,000 paise)</span>
            </div>

            <div className="p-3.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] text-center">
              <p className="text-xs font-bold text-[#475467]">Dinner Half Diet</p>
              <p className="text-lg font-black font-numeric text-[#0F5132] mt-1">
                {formatPaise(6000)}
              </p>
              <span className="text-[10px] text-[#667085]">6,000 paise</span>
            </div>

            <div className="p-3.5 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] text-center">
              <p className="text-xs font-bold text-[#475467]">Dinner Full Diet</p>
              <p className="text-lg font-black font-numeric text-[#0F5132] mt-1">
                {formatPaise(8000)}
              </p>
              <span className="text-[10px] text-[#667085]">Default (8,000 paise)</span>
            </div>
          </div>
        </Card>

        {/* 4. Payment UPI & Direct Collection */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <h2 className="text-base font-bold text-[#101828]">
              UPI ID &amp; Payment Collection
            </h2>
            <Badge variant="neutral" size="sm">
              Direct Bank UPI
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Owner UPI ID (VPA)"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              leftIcon={<span className="font-bold text-xs">UPI</span>}
              isMono
              hint="Students pay monthly ledger dues directly to this VPA"
            />
            <div className="flex items-end">
              <Button
                variant="secondary"
                size="md"
                onClick={handleSaveSettings}
                className="w-full sm:w-auto"
              >
                Update UPI VPA
              </Button>
            </div>
          </div>

          {/* UPI QR Standee Image Upload & Preview */}
          <div className="p-4 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl border border-[#D0D5DD] bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                {upiQrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={upiQrUrl}
                    alt="Mess UPI QR Code"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-[#98A2B3]" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-[#101828] block">
                  Custom UPI Payment QR Standee
                </span>
                <span className="text-[11px] text-[#667085] block mt-0.5">
                  Uploaded image appears inside student Passbook &quot;Show QR&quot; popup
                </span>
                {upiQrUrl && (
                  <span className="text-[10px] text-[#0F5132] font-semibold mt-1 inline-flex items-center gap-1">
                    <Check className="w-3 h-3" /> QR Image active
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleQrUpload}
                />
                <span className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F2F4F7] transition-colors shadow-xs">
                  <Upload className="w-3.5 h-3.5 text-[#0F5132]" />
                  {isUploadingQr ? "Uploading..." : "Upload New QR Image"}
                </span>
              </label>
            </div>
          </div>
        </Card>

        {/* 5. Holidays & Closures Fast Link */}
        <Card className="p-5 border-[#FDE68A] bg-[#FEF3C7]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#FDE68A] flex items-center justify-center text-[#B45309] shrink-0">
              <CalendarOff className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#92400E]">
                Holiday &amp; Festival Closures
              </h3>
              <p className="text-xs text-[#78350F] mt-0.5">
                Declare mess off for Diwali, Holi, or weekly kitchen maintenance. Skips are auto-applied with ₹0 charged.
              </p>
            </div>
          </div>

          <Link href="/owner/holidays">
            <Button
              variant="amber"
              size="md"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Manage Holidays
            </Button>
          </Link>
        </Card>
      </main>

      {/* QR Standee Modal */}
      <QrStandeeModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        messName={messName}
        slug="annapurna-tiffin"
        joinCode={joinCode}
        address={address}
        phone={phone}
      />
    </div>
  );
}
