"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveOwnerMess, OwnerAuthContext } from "@/lib/domain/authGuards";
import { AppShell } from "@/components/layout/AppShell";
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
  ArrowLeft,
  Sliders,
  Plus,
  Trash2,
  HelpCircle,
  Compass,
  LogOut,
  Leaf,
  Utensils,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { QrStandeeModal } from "@/components/owner/QrStandeeModal";
import { formatPaise, rupeesToPaise } from "@/lib/domain/currency";
import { formatTime12h } from "@/lib/utils/timeFormat";
import { TimePicker12h } from "@/components/ui/TimePicker12h";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";
import { updateMessSettingsAction, saveMessPortionsAction, saveMessSlotsAction, requestMessDeletionAction } from "@/app/actions/ownerActions";

import { Upload, Image as ImageIcon } from "lucide-react";

interface SettingsSlot {
  id?: string;
  name: string;
  startTime: string;
  endTime: string;
  cutoffType: "previous_day_time" | "hours_before";
  cutoffTime: string;
  isActive: boolean;
}

interface SettingsPortion {
  id?: string;
  slotName: "Lunch" | "Dinner";
  name: string;
  priceRupees: string;
  pricePaise: number;
  isDefault: boolean;
  isCustom: boolean;
  note?: string;
}

export default function OwnerSettingsPage() {
  const { t, language } = useLanguage();
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveAlert, setSaveAlert] = useState(false);

  // Settings State
  const [messName, setMessName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [upiId, setUpiId] = useState("");
  const [upiQrUrl, setUpiQrUrl] = useState<string>("");
  const [isUploadingQr, setIsUploadingQr] = useState(false);
  const [walkInMode, setWalkInMode] = useState(true);
  const [allowPause, setAllowPause] = useState(true);
  const [isPublic, setIsPublic] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [isDeletionScheduled, setIsDeletionScheduled] = useState(false);
  const [areaLandmark, setAreaLandmark] = useState("");
  const [dietType, setDietType] = useState<"pure_veg" | "veg_nonveg">("pure_veg");
  const [billingCycleType, setBillingCycleType] = useState<"calendar_first" | "joining_anniversary">("calendar_first");

  const [activeMessId, setActiveMessId] = useState<string>("");

  const [lunchPortions, setLunchPortions] = useState<SettingsPortion[]>([]);
  const [dinnerPortions, setDinnerPortions] = useState<SettingsPortion[]>([]);

  // Meal Slots & Cutoff State
  const [slots, setSlots] = useState<SettingsSlot[]>([
    {
      name: "Lunch",
      startTime: "12:30",
      endTime: "14:30",
      cutoffType: "hours_before",
      cutoffTime: "10:30",
      isActive: true,
    },
    {
      name: "Dinner",
      startTime: "19:30",
      endTime: "21:30",
      cutoffType: "hours_before",
      cutoffTime: "17:30",
      isActive: true,
    },
  ]);
  const [isSavingSlots, setIsSavingSlots] = useState(false);
  const [slotsSaveAlert, setSlotsSaveAlert] = useState(false);

  const [ownerCtx, setOwnerCtx] = useState<OwnerAuthContext | null>(null);

  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then((ctx) => {
      if (!ctx) return;
      setOwnerCtx(ctx);
      const resolvedId = ctx.activeMess.id;
      setActiveMessId(resolvedId);
      supabase
        .from("messes")
        .select("name, address, phone, join_code, upi_id, upi_qr_url, walk_in_mode, allow_pause, is_public, area_landmark, diet_type, is_published, notes, billing_cycle_type")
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
            if (typeof m.is_public === "boolean") setIsPublic(m.is_public);
            if (typeof m.is_published === "boolean") setIsPublished(m.is_published);
            if (m.notes && m.notes.includes("DELETION_ARCHIVE_REQUESTED")) setIsDeletionScheduled(true);
            if (m.area_landmark) setAreaLandmark(m.area_landmark);
            if (m.diet_type === "pure_veg" || m.diet_type === "veg_nonveg") setDietType(m.diet_type);
            if (m.billing_cycle_type === "calendar_first" || m.billing_cycle_type === "joining_anniversary") {
              setBillingCycleType(m.billing_cycle_type);
            }
          }
        });

      // Load portion types
      supabase
        .from("portion_types")
        .select("id, slot_id, name, price_paise, is_default, is_custom, meal_slots(name)")
        .eq("mess_id", resolvedId)
        .then(({ data }) => {
          if (data && data.length > 0) {
            const loadedLunch: SettingsPortion[] = [];
            const loadedDinner: SettingsPortion[] = [];
            for (const row of (data as any[])) {
              const slotName = row.meal_slots?.name?.toLowerCase() === "dinner" ? "Dinner" : "Lunch";
              const item: SettingsPortion = {
                id: row.id,
                slotName,
                name: row.name,
                priceRupees: String(row.price_paise / 100),
                pricePaise: row.price_paise,
                isDefault: Boolean(row.is_default),
                isCustom: Boolean(row.is_custom),
              };
              if (slotName === "Lunch") loadedLunch.push(item);
              else loadedDinner.push(item);
            }
            if (loadedLunch.length > 0) setLunchPortions(loadedLunch);
            if (loadedDinner.length > 0) setDinnerPortions(loadedDinner);
          }
        });

      // Load meal slots & cutoffs
      supabase
        .from("meal_slots")
        .select("id, name, start_time, end_time, cutoff_type, cutoff_time, is_active")
        .eq("mess_id", resolvedId)
        .order("start_time", { ascending: true })
        .then(({ data }) => {
          if (data && data.length > 0) {
            setSlots(
              (data as any[]).map((s) => ({
                id: s.id,
                name: s.name,
                startTime: (s.start_time || "12:30").substring(0, 5),
                endTime: (s.end_time || "14:30").substring(0, 5),
                cutoffType: s.cutoff_type === "previous_day_time" ? "previous_day_time" : "hours_before",
                cutoffTime: (s.cutoff_time || (s.name.toLowerCase().includes("dinner") ? "17:30" : "10:30")).substring(0, 5),
                isActive: s.is_active ?? true,
              }))
            );
          }
        });
    });
  }, []);

  const COMMON_SLOT_NAMES = ["Breakfast / Morning", "Lunch", "Evening Snacks", "Dinner"];

  const handleAddSlot = () => {
    const isMorningPresent = slots.some((s) => s.name.toLowerCase().includes("morning") || s.name.toLowerCase().includes("breakfast"));
    const newName = isMorningPresent ? "Evening Snacks" : "Breakfast / Morning";
    const newStart = isMorningPresent ? "16:30" : "07:30";
    const newEnd = isMorningPresent ? "18:00" : "09:30";
    const newCutoff = isMorningPresent ? "15:00" : "22:00";
    const newCutoffType = isMorningPresent ? ("hours_before" as const) : ("previous_day_time" as const);

    setSlots((prev) => [
      ...prev,
      {
        name: newName,
        startTime: newStart,
        endTime: newEnd,
        cutoffType: newCutoffType,
        cutoffTime: newCutoff,
        isActive: true,
      },
    ]);
  };

  const handleToggleSlotActive = (index: number) => {
    const activeCount = slots.filter((s) => s.isActive).length;
    if (slots[index].isActive && activeCount <= 1) {
      alert("At least one meal slot must remain active.");
      return;
    }
    const newSlots = [...slots];
    newSlots[index].isActive = !newSlots[index].isActive;
    setSlots(newSlots);
  };

  const handleRemoveSlot = (index: number) => {
    const activeCount = slots.filter((s) => s.isActive).length;
    if (slots[index].isActive && activeCount <= 1) {
      alert("At least one meal slot must remain active.");
      return;
    }
    // If it's a newly added unsaved slot, remove it. If persisted, safely set isActive = false
    if (!slots[index].id) {
      setSlots((prev) => prev.filter((_, i) => i !== index));
    } else {
      const newSlots = [...slots];
      newSlots[index].isActive = false;
      setSlots(newSlots);
    }
  };

  const handleSaveSlots = async () => {
    if (!activeMessId) return;
    const activeCount = slots.filter((s) => s.isActive).length;
    if (activeCount === 0) {
      alert("At least one meal slot must remain active.");
      return;
    }
    setIsSavingSlots(true);
    try {
      const res = await saveMessSlotsAction({
        messId: activeMessId,
        slots: slots.map((s) => ({
          id: s.id,
          name: s.name,
          startTime: s.startTime,
          endTime: s.endTime,
          cutoffType: s.cutoffType,
          cutoffTime: s.cutoffTime,
          isActive: s.isActive,
        })),
      });
      if (res.success) {
        setSlotsSaveAlert(true);
        setTimeout(() => setSlotsSaveAlert(false), 3000);
      }
    } finally {
      setIsSavingSlots(false);
    }
  };

  const joinUrl = typeof window !== "undefined" && joinCode
    ? `${window.location.origin}/join?code=${joinCode}`
    : "https://messkhata.in/join";

  const handleCopyLink = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const [uploadError, setUploadError] = useState("");
  const [deletionStatus, setDeletionStatus] = useState("");
  const [isDeletingMess, setIsDeletingMess] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");

    // Strict validation: max 2MB
    if (file.size > 2 * 1024 * 1024) {
      setUploadError("Image size exceeds 2MB limit. Please upload an image under 2MB.");
      return;
    }

    // Strict validation: only png, jpeg, webp
    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setUploadError("Invalid format. Only PNG, JPEG, or WebP images are allowed.");
      return;
    }

    setIsUploadingQr(true);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${activeMessId}/upi-qr.${ext}`;

      const { data, error } = await supabase.storage
        .from("mess-assets")
        .upload(filePath, file, { upsert: true });

      if (error) {
        console.warn("Storage upload notice (falling back to data URL):", error.message);
        const reader = new FileReader();
        reader.onload = (event) => {
          setUpiQrUrl(event.target?.result as string);
          setIsUploadingQr(false);
          setSaveAlert(true);
          setTimeout(() => setSaveAlert(false), 3000);
        };
        reader.readAsDataURL(file);
      } else if (data) {
        const { data: publicUrlData } = supabase.storage
          .from("mess-assets")
          .getPublicUrl(data.path);
        setUpiQrUrl(publicUrlData.publicUrl);
        setIsUploadingQr(false);
        setSaveAlert(true);
        setTimeout(() => setSaveAlert(false), 3000);
      }
    } catch (err: any) {
      console.warn("Storage upload error:", err);
      setIsUploadingQr(false);
      setUploadError("Failed to upload image. Please try again.");
    }
  };

  const handleRequestMessDeletion = async () => {
    setIsDeleteModalOpen(true);
  };

  const handleConfirmMessDeletion = async () => {
    setIsDeletingMess(true);
    setDeletionStatus("");
    const res = await requestMessDeletionAction({ messId: activeMessId });
    setIsDeletingMess(false);
    setDeletionStatus(res.message);
    setIsDeleteModalOpen(false);
  };

  const [isSaving, setIsSaving] = useState(false);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      await updateMessSettingsAction({
        messId: activeMessId,
        name: messName,
        phone: phone.replace(/\D/g, ""),
        address,
        upiId,
        upiQrUrl,
        walkInMode,
        allowPause,
        isPublic,
        areaLandmark,
        dietType,
        billingCycleType,
      });

      const allPortions = [
        ...lunchPortions.map((p) => ({
          id: p.id,
          slotName: "Lunch" as const,
          name: p.name,
          pricePaise: rupeesToPaise(p.priceRupees),
          isDefault: p.isDefault,
          isCustom: p.isCustom,
        })),
        ...dinnerPortions.map((p) => ({
          id: p.id,
          slotName: "Dinner" as const,
          name: p.name,
          pricePaise: rupeesToPaise(p.priceRupees),
          isDefault: p.isDefault,
          isCustom: p.isCustom,
        })),
      ];

      await saveMessPortionsAction({
        messId: activeMessId,
        portions: allPortions,
      });

      setSaveAlert(true);
      setTimeout(() => setSaveAlert(false), 3000);
    } catch (err) {
      console.warn("Failed to save mess settings:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppShell
      role="owner"
      activeTab="settings"
      messName={ownerCtx?.activeMess.name || messName}
      messCode={ownerCtx?.activeMess.joinCode || joinCode}
      userName={ownerCtx?.profile.fullName}
    >
      <div className="space-y-6 max-w-5xl mx-auto w-full">
        {/* Prominent Back Button linking to Kitchen */}
        <div>
          <Link
            href="/owner/kitchen"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F5132] mb-3 transition-colors select-none group"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            <span>{t("backToKitchen")}</span>
          </Link>
        </div>

        {saveAlert && (
          <Alert variant="success" onDismiss={() => setSaveAlert(false)}>
            {t("savedSuccessfully")}
          </Alert>
        )}

        {/* Page Title & Fast Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              {t("settingsTitle")}
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
              {t("settingsSubtitle")}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/owner/setup"
              className="inline-flex items-center justify-center font-medium rounded-lg transition-colors bg-white text-[#101828] border border-[#E4E7EC] hover:bg-[#F9FAFB] h-11 px-4 text-sm gap-2 min-h-[44px] shadow-[0_1px_2px_rgba(16,24,40,0.05)]"
            >
              <Edit2 className="w-4 h-4" />
              <span>{t("ownerMessSetupWizard")}</span>
            </Link>
            <Button
              variant="primary"
              size="md"
              onClick={handleSaveSettings}
              disabled={isSaving}
              isLoading={isSaving}
            >
              {t("saveChanges")}
            </Button>
          </div>
        </div>

        {/* Language Preference Card */}
        <Card elevated className="p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-2.5">
            <div>
              <h2 className="text-sm font-bold text-[#101828]">
                {t("languageSettingTitle")}
              </h2>
              <p className="text-[11px] text-[#667085]">
                {t("languageSettingSubtitle")}
              </p>
            </div>
          </div>
          <LanguageSwitcher variant="card" />
        </Card>

        {/* Mess Closures & Holidays Quick Action Card */}
        <Card elevated className="p-5 sm:p-6 space-y-3.5 border-l-4 border-l-[#B45309]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309] shrink-0">
                <CalendarOff className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101828]">
                  {t("holidaysTitle")}
                </h2>
                <p className="text-xs text-[#667085]">
                  Declare emergency same-day or planned closures. Students are automatically debited ₹0.
                </p>
              </div>
            </div>

            <Link href="/owner/holidays">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CalendarOff className="w-3.5 h-3.5" />}
                className="bg-[#B45309] hover:bg-[#92400E] border-transparent text-white whitespace-nowrap font-bold min-h-[44px] px-3.5"
              >
                {t("declareHoliday")}
              </Button>
            </Link>
          </div>
        </Card>

        {/* 1. Identity & Student Join Code Card */}
        <Card elevated className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101828]">{t("messProfile")}</h2>
                <p className="text-xs text-[#667085]">
                  Public details shown to students in their app
                </p>
              </div>
            </div>
            {isDeletionScheduled ? (
              <Badge variant="danger" dot size="sm">
                Deletion Scheduled (Archived)
              </Badge>
            ) : isPublished ? (
              <Badge variant="emerald" dot size="sm">
                Published &amp; Active
              </Badge>
            ) : (
              <Badge variant="amber" dot size="sm">
                Unpublished (Private)
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t("messNameLabel")}
              value={messName}
              onChange={(e) => setMessName(e.target.value)}
            />
            <Input
              label={t("ownerContactPhoneLabel")}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <div className="sm:col-span-2">
              <Input
                label={t("messLocationLabel")}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </div>

          {/* Quick-Join Share Card */}
          <div className="p-4 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-[#0F5132] uppercase tracking-wider block">
                {t("studentQuickJoinCode")}
              </span>
              <span className="text-2xl font-black font-numeric text-[#0F5132] tracking-widest mt-0.5 block">
                {joinCode}
              </span>
              <p className="text-xs text-[#065F46] mt-1 break-all">
                Link: <span className="font-mono">{joinUrl}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <Button
                variant="secondary"
                size="sm"
                className="whitespace-nowrap px-3 text-xs min-h-[44px] select-none"
                onClick={handleCopyLink}
                leftIcon={copied ? <Check className="w-3.5 h-3.5 text-[#0F5132]" /> : <Copy className="w-3.5 h-3.5" />}
              >
                {copied ? t("copied") : t("copyLink")}
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="whitespace-nowrap px-3 text-xs min-h-[44px] select-none"
                onClick={() => setIsQrModalOpen(true)}
                leftIcon={<QrCode className="w-3.5 h-3.5" />}
              >
                {t("printStandee")}
              </Button>
            </div>
          </div>
        </Card>

        {/* Public Mess Discovery Toggle Card */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] shrink-0 mt-0.5">
                <Compass className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#101828]">
                    {t("listInStudentDiscovery")}
                  </h2>
                  <Badge variant={isPublic ? "emerald" : "neutral"} size="sm">
                    {isPublic ? t("publicBadge") : t("inviteOnlyBadge")}
                  </Badge>
                </div>
                <p className="text-xs text-[#475467] leading-relaxed max-w-xl">
                  {t("discoveryDescription")}
                </p>
              </div>
            </div>

            {/* Toggle Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={isPublic}
              onClick={() => setIsPublic(!isPublic)}
              className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer shrink-0 mt-1 ${
                isPublic ? "bg-[#0F5132]" : "bg-[#D0D5DD]"
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                  isPublic ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {isPublic && (
            <div className="p-4 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC] grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in">
              <div className="sm:col-span-2">
                <Input
                  label={t("areaLandmarkLabel")}
                  placeholder="e.g. Loni Kalbhor, Near MIT ADT Campus"
                  value={areaLandmark}
                  onChange={(e) => setAreaLandmark(e.target.value)}
                  hint="Students search by nearby hostels, colleges, and landmarks"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1.5">
                  {t("dietTypeLabel")}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDietType("pure_veg")}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border text-center transition-all inline-flex items-center justify-center gap-1.5 ${
                      dietType === "pure_veg"
                        ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                        : "bg-white text-[#344054] border-[#D0D5DD] hover:bg-[#F2F4F7]"
                    }`}
                  >
                    <Leaf className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t("pureVeg")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDietType("veg_nonveg")}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border text-center transition-all inline-flex items-center justify-center gap-1.5 ${
                      dietType === "veg_nonveg"
                        ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                        : "bg-white text-[#344054] border-[#D0D5DD] hover:bg-[#F2F4F7]"
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t("vegNonVeg")}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSaveSettings}
                  disabled={isSaving}
                  isLoading={isSaving}
                  className="w-full sm:w-auto min-h-[44px] select-none"
                >
                  {t("saveChanges")}
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Monthly Billing & Reminder Rule Card */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] shrink-0 mt-0.5">
              <CalendarDays className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#101828]">
                {t("billingCycleRuleTitle")}
              </h2>
              <p className="text-xs text-[#475467] leading-relaxed max-w-xl">
                {t("billingCycleRuleSubtitle")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Option 1: calendar_first */}
            <button
              type="button"
              onClick={() => setBillingCycleType("calendar_first")}
              className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                billingCycleType === "calendar_first"
                  ? "bg-[#ECFDF3] border-[#0F5132] ring-2 ring-[#0F5132]/20"
                  : "bg-white border-[#E4E7EC] hover:bg-[#F9FAFB]"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                <span className="text-xs font-bold text-[#101828]">
                  {t("billingCycleCalendarFirstTitle")}
                </span>
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                  {t("billingCycleCalendarFirstBadge")}
                </span>
              </div>
              <p className="text-[11px] text-[#475467] leading-relaxed">
                {t("billingCycleCalendarFirstSubtitle")}
              </p>
            </button>

            {/* Option 2: joining_anniversary */}
            <button
              type="button"
              onClick={() => setBillingCycleType("joining_anniversary")}
              className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                billingCycleType === "joining_anniversary"
                  ? "bg-[#ECFDF3] border-[#0F5132] ring-2 ring-[#0F5132]/20"
                  : "bg-white border-[#E4E7EC] hover:bg-[#F9FAFB]"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-[#101828]">
                  {t("billingCycleJoiningAnniversaryTitle")}
                </span>
              </div>
              <p className="text-[11px] text-[#475467] leading-relaxed">
                {t("billingCycleJoiningAnniversarySubtitle")}
              </p>
            </button>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveSettings}
              disabled={isSaving}
              isLoading={isSaving}
              className="min-h-[44px] select-none"
            >
              {t("saveChanges")}
            </Button>
          </div>
        </Card>

        {/* 2. Meal Slots & Cutoffs */}
        <Card elevated className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309]">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101828]">
                  {t("cutoffRules")}
                </h2>
                <p className="text-xs text-[#667085]">
                  Times when students can eat and manual deadline for skipping
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline-emerald"
                size="sm"
                onClick={handleAddSlot}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                className="text-xs min-h-[40px] px-3 select-none"
              >
                {t("addCustomSlot")}
              </Button>
              <Link
                href="/owner/setup"
                className="inline-flex items-center justify-center font-medium rounded-lg transition-colors text-xs text-[#475467] hover:bg-[#F2F4F7] h-10 px-3 select-none"
              >
                {t("ownerMessSetupWizard")}
              </Link>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveSlots}
                disabled={isSavingSlots}
                isLoading={isSavingSlots}
                className="text-xs min-h-[40px] px-4 select-none"
              >
                {t("saveChanges")}
              </Button>
            </div>
          </div>

          {slotsSaveAlert && (
            <Alert variant="success">
              Meal slot cutoff rules saved successfully to Supabase.
            </Alert>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {slots.map((slot, index) => {
              const defaultCutoff = slot.name.toLowerCase().includes("dinner") ? "17:30" : "10:30";
              const currentCutoff = slot.cutoffTime || defaultCutoff;
              const isPrevDay = slot.cutoffType === "previous_day_time";

              return (
                <div
                  key={slot.id || index}
                  className={cn(
                    "p-4 rounded-xl border bg-white space-y-3.5 transition-all",
                    slot.isActive ? "border-[#E4E7EC]" : "border-[#EAECF0] bg-[#F9FAFB]/70 opacity-80"
                  )}
                >
                  <div className="flex items-start justify-between border-b border-[#F2F4F7] pb-2.5 gap-2">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-[#0F5132] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <input
                          type="text"
                          value={slot.name}
                          onChange={(e) => {
                            const newSlots = [...slots];
                            newSlots[index].name = e.target.value;
                            setSlots(newSlots);
                          }}
                          className="font-bold text-sm text-[#101828] border-b border-transparent hover:border-[#D0D5DD] focus:border-[#0F5132] focus:outline-none px-1"
                          placeholder="Slot Name"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1 pl-7">
                        {COMMON_SLOT_NAMES.map((commonName) => (
                          <button
                            key={commonName}
                            type="button"
                            onClick={() => {
                              const newSlots = [...slots];
                              newSlots[index].name = commonName;
                              if (commonName.toLowerCase().includes("morning") || commonName.toLowerCase().includes("breakfast")) {
                                newSlots[index].startTime = "07:30";
                                newSlots[index].endTime = "09:30";
                                newSlots[index].cutoffTime = "22:00";
                                newSlots[index].cutoffType = "previous_day_time";
                              } else if (commonName.toLowerCase().includes("dinner")) {
                                newSlots[index].startTime = "19:30";
                                newSlots[index].endTime = "21:30";
                                newSlots[index].cutoffTime = "17:30";
                                newSlots[index].cutoffType = "hours_before";
                              } else if (commonName.toLowerCase().includes("snack")) {
                                newSlots[index].startTime = "16:30";
                                newSlots[index].endTime = "18:00";
                                newSlots[index].cutoffTime = "15:00";
                                newSlots[index].cutoffType = "hours_before";
                              } else {
                                newSlots[index].startTime = "12:30";
                                newSlots[index].endTime = "14:30";
                                newSlots[index].cutoffTime = "10:30";
                                newSlots[index].cutoffType = "hours_before";
                              }
                              setSlots(newSlots);
                            }}
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[10px] font-semibold border transition-colors",
                              slot.name === commonName
                                ? "bg-[#ECFDF3] text-[#0F5132] border-[#A7F3D0]"
                                : "bg-white text-[#667085] border-[#E4E7EC] hover:bg-[#F9FAFB]"
                            )}
                          >
                            {commonName}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleSlotActive(index)}
                        className={cn(
                          "px-2 py-1 rounded-md text-[11px] font-bold border transition-colors",
                          slot.isActive
                            ? "bg-[#ECFDF3] text-[#0F5132] border-[#A7F3D0]"
                            : "bg-[#F2F4F7] text-[#667085] border-[#D0D5DD]"
                        )}
                      >
                        {slot.isActive ? (language === "hi" ? "सक्रिय" : language === "mr" ? "सक्रिय" : "Active") : (language === "hi" ? "निष्क्रिय" : language === "mr" ? "निष्क्रिय" : "Inactive")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(index)}
                        className="p-1 text-[#667085] hover:text-[#B42318] hover:bg-[#FEF3F2] rounded-md transition-colors"
                        title="Deactivate or Remove Slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Serving Timings (12-hour AM/PM format) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <TimePicker12h
                      label={t("servingStartTime")}
                      value={slot.startTime}
                      onChange={(newTime24) => {
                        const newSlots = [...slots];
                        newSlots[index].startTime = newTime24;
                        setSlots(newSlots);
                      }}
                    />
                    <TimePicker12h
                      label={t("servingEndTime")}
                      value={slot.endTime}
                      onChange={(newTime24) => {
                        const newSlots = [...slots];
                        newSlots[index].endTime = newTime24;
                        setSlots(newSlots);
                      }}
                    />
                  </div>

                  {/* Day Selector Pill Buttons */}
                  <div>
                    <label className="text-xs font-bold text-[#344054] block mb-1">
                      {t("cutoffDayLabel")}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const newSlots = [...slots];
                          newSlots[index].cutoffType = "hours_before";
                          setSlots(newSlots);
                        }}
                        className={cn(
                          "py-2 px-3 rounded-lg text-xs font-bold border transition-all text-center",
                          !isPrevDay
                            ? "bg-[#0F5132] text-white border-[#0F5132] shadow-sm"
                            : "bg-[#F9FAFB] text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
                        )}
                      >
                        {t("sameDay")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const newSlots = [...slots];
                          newSlots[index].cutoffType = "previous_day_time";
                          setSlots(newSlots);
                        }}
                        className={cn(
                          "py-2 px-3 rounded-lg text-xs font-bold border transition-all text-center",
                          isPrevDay
                            ? "bg-[#0F5132] text-white border-[#0F5132] shadow-sm"
                            : "bg-[#F9FAFB] text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
                        )}
                      >
                        {t("previousDay")}
                      </button>
                    </div>
                  </div>

                  {/* Manual 12-Hour Time Picker */}
                  <TimePicker12h
                    label={t("cutoffDeadlineTimeLabel")}
                    value={currentCutoff}
                    onChange={(newTime24) => {
                      const newSlots = [...slots];
                      newSlots[index].cutoffTime = newTime24;
                      setSlots(newSlots);
                    }}
                  />

                  {/* Live Confirmation Helper */}
                  <div className="p-2.5 rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] text-xs text-[#166534] flex items-start gap-2">
                    <Clock className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">
                        {t("studentsMustSkipBefore")} {formatTime12h(currentCutoff)} IST ({isPrevDay ? t("onThePreviousDay") : t("onTheSameDay")}).
                      </span>
                      <p className="text-[11px] text-[#475467] mt-0.5">
                        {t("afterCutoffLockedDesc")}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* 3. Portions & Pricing Manager */}
        <Card elevated className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                <IndianRupee className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101828]">
                  {t("portionsPrices")}
                </h2>
                <p className="text-xs text-[#667085]">
                  Manage standard diet rates and custom thalis (e.g. Chicken/Paneer Thali)
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveSettings}
              className="text-xs min-h-[44px] px-3.5 select-none"
            >
              {t("saveChanges")}
            </Button>
          </div>

          {/* Lunch Portions Manager */}
          <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#101828]">{t("lunch")} {t("slotPortionsHeading")}</span>
                <Badge variant="neutral" size="sm">12:30 - 14:30</Badge>
              </div>
              <Button
                type="button"
                variant="outline-emerald"
                size="sm"
                onClick={() => {
                  setLunchPortions([
                    ...lunchPortions,
                    {
                      id: `custom-lunch-${Date.now()}`,
                      slotName: "Lunch",
                      name: "Paneer Special Thali",
                      priceRupees: "110",
                      pricePaise: 11000,
                      isDefault: false,
                      isCustom: true,
                    },
                  ]);
                }}
                className="text-xs min-h-[44px] px-3 select-none"
              >
                {t("addCustomOption")}
              </Button>
            </div>

            {/* Primary Rows */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-[#475467] uppercase tracking-wider block">
                {t("primaryDietPortions")}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {lunchPortions.filter(p => !p.isCustom).map((p) => (
                  <div key={p.id || p.name} className="p-3 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#101828]">{p.name}</span>
                      {p.isDefault && <Badge variant="emerald" size="sm">{t("defaultBadge")}</Badge>}
                    </div>
                    <Input
                      label="Price (₹)"
                      value={p.priceRupees}
                      onChange={(e) => {
                        const updated = lunchPortions.map(item => item === p ? {
                          ...item,
                          priceRupees: e.target.value,
                          pricePaise: rupeesToPaise(e.target.value),
                        } : item);
                        setLunchPortions(updated);
                      }}
                      leftIcon={<span className="font-bold text-xs">₹</span>}
                      isMono
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Options */}
            {lunchPortions.some(p => p.isCustom) && (
              <div className="space-y-2 pt-2 border-t border-[#F2F4F7]">
                <span className="text-[11px] font-bold text-[#0F5132] uppercase tracking-wider block">
                  {t("customSpecialHeading")}
                </span>
                <div className="space-y-2">
                  {lunchPortions.filter(p => p.isCustom).map((p) => (
                    <div key={p.id || p.name} className="flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF3]/40">
                      <div className="flex-1 w-full">
                        <Input
                          placeholder={t("portionNamePlaceholder")}
                          value={p.name}
                          onChange={(e) => {
                            const updated = lunchPortions.map(item => item === p ? { ...item, name: e.target.value } : item);
                            setLunchPortions(updated);
                          }}
                        />
                      </div>
                      <div className="w-full sm:w-32">
                        <Input
                          placeholder={t("pricePlaceholder")}
                          value={p.priceRupees}
                          onChange={(e) => {
                            const updated = lunchPortions.map(item => item === p ? {
                              ...item,
                              priceRupees: e.target.value,
                              pricePaise: rupeesToPaise(e.target.value),
                            } : item);
                            setLunchPortions(updated);
                          }}
                          leftIcon={<span className="font-bold text-xs">₹</span>}
                          isMono
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setLunchPortions(lunchPortions.filter(item => item !== p))}
                        className="p-2 text-[#B42318] hover:bg-[#FEF3F2] rounded-lg transition-colors shrink-0 self-end sm:self-auto"
                        title="Delete custom option"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dinner Portions Manager */}
          <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#101828]">{t("dinner")} {t("slotPortionsHeading")}</span>
                <Badge variant="neutral" size="sm">19:30 - 21:30</Badge>
              </div>
              <Button
                type="button"
                variant="outline-emerald"
                size="sm"
                onClick={() => {
                  setDinnerPortions([
                    ...dinnerPortions,
                    {
                      id: `custom-dinner-${Date.now()}`,
                      slotName: "Dinner",
                      name: "Chicken Thali",
                      priceRupees: "120",
                      pricePaise: 12000,
                      isDefault: false,
                      isCustom: true,
                    },
                  ]);
                }}
                className="text-xs min-h-[44px] px-3 select-none"
              >
                {t("addCustomOption")}
              </Button>
            </div>

            {/* Primary Rows */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-[#475467] uppercase tracking-wider block">
                {t("primaryDietPortions")}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {dinnerPortions.filter(p => !p.isCustom).map((p) => (
                  <div key={p.id || p.name} className="p-3 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#101828]">{p.name}</span>
                      {p.isDefault && <Badge variant="emerald" size="sm">{t("defaultBadge")}</Badge>}
                    </div>
                    <Input
                      label="Price (₹)"
                      value={p.priceRupees}
                      onChange={(e) => {
                        const updated = dinnerPortions.map(item => item === p ? {
                          ...item,
                          priceRupees: e.target.value,
                          pricePaise: rupeesToPaise(e.target.value),
                        } : item);
                        setDinnerPortions(updated);
                      }}
                      leftIcon={<span className="font-bold text-xs">₹</span>}
                      isMono
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Options */}
            {dinnerPortions.some(p => p.isCustom) && (
              <div className="space-y-2 pt-2 border-t border-[#F2F4F7]">
                <span className="text-[11px] font-bold text-[#0F5132] uppercase tracking-wider block">
                  {t("customSpecialHeading")}
                </span>
                <div className="space-y-2">
                  {dinnerPortions.filter(p => p.isCustom).map((p) => (
                    <div key={p.id || p.name} className="flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF3]/40">
                      <div className="flex-1 w-full">
                        <Input
                          placeholder={t("portionNamePlaceholder")}
                          value={p.name}
                          onChange={(e) => {
                            const updated = dinnerPortions.map(item => item === p ? { ...item, name: e.target.value } : item);
                            setDinnerPortions(updated);
                          }}
                        />
                      </div>
                      <div className="w-full sm:w-32">
                        <Input
                          placeholder={t("pricePlaceholder")}
                          value={p.priceRupees}
                          onChange={(e) => {
                            const updated = dinnerPortions.map(item => item === p ? {
                              ...item,
                              priceRupees: e.target.value,
                              pricePaise: rupeesToPaise(e.target.value),
                            } : item);
                            setDinnerPortions(updated);
                          }}
                          leftIcon={<span className="font-bold text-xs">₹</span>}
                          isMono
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setDinnerPortions(dinnerPortions.filter(item => item !== p))}
                        className="p-2 text-[#B42318] hover:bg-[#FEF3F2] rounded-lg transition-colors shrink-0 self-end sm:self-auto"
                        title="Delete custom option"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* 4. Payment UPI & Direct Collection */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <h2 className="text-base font-bold text-[#101828]">
              {t("upiPaymentTitle")}
            </h2>
            <Badge variant="neutral" size="sm">
              Direct Bank UPI
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t("ownerUpiIdLabel")}
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              leftIcon={<span className="font-bold text-xs">UPI</span>}
              isMono
              hint={t("ownerUpiIdHint")}
            />
            <div className="flex items-end">
              <Button
                variant="secondary"
                size="md"
                onClick={handleSaveSettings}
                className="w-full sm:w-auto"
              >
                {t("saveChanges")}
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
                  <div className="flex flex-col items-center justify-center text-center p-1">
                    <ImageIcon className="w-5 h-5 text-[#98A2B3]" />
                    <span className="text-[9px] text-[#667085] font-medium leading-tight mt-0.5">No QR</span>
                  </div>
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-[#101828] block">
                  Custom UPI Payment QR Standee
                </span>
                <span className="text-[11px] text-[#667085] block mt-0.5">
                  Uploaded image appears inside student Passbook &quot;Show QR&quot; popup
                </span>
                {upiQrUrl ? (
                  <span className="text-[10px] text-[#0F5132] font-semibold mt-1 inline-flex items-center gap-1">
                    <Check className="w-3 h-3" /> QR Image active
                  </span>
                ) : (
                  <span className="text-[10px] text-[#667085] mt-1 inline-block">
                    Upload your shop&apos;s GPay/PhonePe QR sticker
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
                  {isUploadingQr ? "..." : t("uploadQrImage")}
                </span>
              </label>
            </div>
          </div>
          {uploadError && (
            <p className="text-xs text-[#B42318] font-semibold mt-2">{uploadError}</p>
          )}
        </Card>

        {/* 5. Account & Mess Deletion (DPDP Act Compliance) */}
        <Card className="p-5 border-[#FECDCA] bg-[#FEF3F2]/30 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#B42318] flex items-center gap-1.5">
                <Trash2 className="w-4 h-4 text-[#B42318]" />
                {t("deleteMessRequest")}
              </h3>
              <p className="text-xs text-[#667085] mt-1 max-w-xl">
                In compliance with India&apos;s Digital Personal Data Protection (DPDP) Act, mess owners can request archival and deletion of their mess workspace. Note: All active student memberships and dues must be fully concluded before final deletion.
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              disabled={isDeletingMess}
              onClick={handleRequestMessDeletion}
              className="text-xs font-bold text-[#B42318] border-[#FECDCA] hover:bg-[#FEE4E2] shrink-0 min-h-[44px] px-3.5 select-none"
            >
              {isDeletingMess ? "..." : t("deleteMessRequest")}
            </Button>
          </div>

          {deletionStatus && (
            <p className="text-xs font-semibold text-[#B42318] bg-white/80 p-2.5 rounded-lg border border-[#FECDCA]">
              {deletionStatus}
            </p>
          )}
        </Card>

        {/* 6. Dedicated Support & Grievance Link */}
        <Card className="p-4 bg-white border-[#E4E7EC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] shrink-0">
              <HelpCircle className="w-4 h-4 text-[#0F5132]" />
            </div>
            <div>
              <span className="text-xs font-bold text-[#101828] block">{t("needSupportHelp")}</span>
              <span className="text-[11px] text-[#667085]">{t("contactSupportDesk")}</span>
            </div>
          </div>
          <Link
            href="/support"
            className="inline-flex items-center justify-center font-medium rounded-lg transition-colors bg-white border border-[#A7F3D0] hover:bg-[#F9FAFB] text-xs font-bold text-[#0F5132] h-9 px-3 gap-1.5 shadow-[0_1px_2px_rgba(16,24,40,0.05)] select-none"
          >
            {t("supportLink")}
          </Link>
        </Card>

        {/* 7. Owner Sign Out */}
        <Card className="p-4 bg-white border-[#FECDCA] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
              <LogOut className="w-4 h-4 text-rose-600" />
            </div>
            <div>
              <span className="text-xs font-bold text-[#101828] block">{t("signOut")}</span>
              <span className="text-[11px] text-[#667085]">Securely exit your owner session on this device</span>
            </div>
          </div>
          <form action="/auth/signout" method="post">
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="text-xs font-bold text-[#B42318] hover:bg-[#FEF3F2] border border-[#FECDCA]"
            >
              {t("signOut")}
            </Button>
          </form>
        </Card>
      </div>

      {/* QR Standee Modal */}
      <QrStandeeModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        messName={messName || "My Mess"}
        slug=""
        joinCode={joinCode}
        address={address}
        phone={phone}
      />

      {/* DPDP Mess Deletion Confirmation Modal */}
      <BottomSheet
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirm Mess Deletion Request"
      >
        <div className="space-y-4 p-4 text-[#101828]">
          <p className="text-sm text-[#475467] leading-relaxed">
            Are you sure you want to request deletion of this mess? In accordance with the DPDP Act, all active student memberships and outstanding balances must be settled before permanent data erasure.
          </p>
          <div className="flex items-center gap-3 justify-end pt-2">
            <Button
              variant="secondary"
              onClick={() => setIsDeleteModalOpen(false)}
              className="text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={isDeletingMess}
              onClick={handleConfirmMessDeletion}
              className="text-xs font-bold"
            >
              {isDeletingMess ? "Verifying memberships..." : "Confirm Deletion Request"}
            </Button>
          </div>
        </div>
      </BottomSheet>
    </AppShell>
  );
}
