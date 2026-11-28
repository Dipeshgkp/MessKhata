"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Building2,
  CalendarDays,
  IndianRupee,
  Layers,
  Clock,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  QrCode,
  Plus,
  Trash2,
  RefreshCw,
  Sparkles,
  Info,
  ShieldCheck,
  Check,
  Sliders,
  Leaf,
  Utensils,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { TimePicker12h } from "@/components/ui/TimePicker12h";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatTime12h } from "@/lib/utils/timeFormat";
import { QrStandeeModal } from "@/components/owner/QrStandeeModal";
import { formatPaise, rupeesToPaise } from "@/lib/domain/currency";
import { validateNoSlotOverlaps, validatePortionPrices, MealSlotInput } from "@/lib/domain/schedule";
import { cn } from "@/lib/utils";
import { createOrPublishMessAction, saveMessPortionsAction, saveMessSlotsAction } from "@/app/actions/ownerActions";

export interface SetupPortion {
  id?: string;
  name: string;
  priceRupees: string;
  pricePaise: number;
  isDefault: boolean;
  isCustom: boolean;
  note?: string;
}

export default function OwnerSetupWizard() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-[#0F5132] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-[#475467]">Loading mess setup...</p>
        </div>
      }
    >
      <OwnerSetupWizardContent />
    </Suspense>
  );
}

function OwnerSetupWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const isExplicitEdit = searchParams.get("mode") === "edit" || searchParams.get("edit") === "true";
  const isExplicitNew = searchParams.get("new") === "true";
  const [isCheckingOwner, setIsCheckingOwner] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function checkOwnerStatus() {
      if (isExplicitEdit || isExplicitNew) {
        setIsCheckingOwner(false);
        return;
      }
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setIsCheckingOwner(false);
          return;
        }
        const { data: messes } = await supabase
          .from("messes")
          .select("id")
          .eq("owner_id", user.id)
          .limit(1);

        if (isMounted) {
          if (messes && messes.length > 0) {
            router.replace("/owner/kitchen");
            return;
          }
          setIsCheckingOwner(false);
        }
      } catch {
        if (isMounted) setIsCheckingOwner(false);
      }
    }
    checkOwnerStatus();
    return () => {
      isMounted = false;
    };
  }, [isExplicitEdit, isExplicitNew, router]);

  const steps = [
    { id: 1, title: t("stepBasicsTitle"), subtitle: t("stepBasicsSubtitle"), icon: Building2 },
    { id: 2, title: t("stepScheduleTitle"), subtitle: t("stepScheduleSubtitle"), icon: CalendarDays },
    { id: 3, title: t("stepPortionsTitle"), subtitle: t("stepPortionsSubtitle"), icon: IndianRupee },
    { id: 4, title: t("stepPlansTitle"), subtitle: t("stepPlansSubtitle"), icon: Layers },
    { id: 5, title: t("stepRulesTitle"), subtitle: t("stepRulesSubtitle"), icon: Clock },
  ];

  const weekdays = [
    { day: 1, label: t("weekdayMon") },
    { day: 2, label: t("weekdayTue") },
    { day: 3, label: t("weekdayWed") },
    { day: 4, label: t("weekdayThu") },
    { day: 5, label: t("weekdayFri") },
    { day: 6, label: t("weekdaySat") },
    { day: 0, label: t("weekdaySun") },
  ];

  const [currentStep, setCurrentStep] = useState(1);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const handlePublishMess = async () => {
    setIsPublishing(true);
    try {
      const res = await createOrPublishMessAction({
        name: messName,
        slug: slug,
        joinCode: joinCode,
        address: address,
        phone: phone,
        upiId: upiId,
        walkInMode: walkInMode,
        allowPause: allowPause,
        isPublic: isPublic,
        areaLandmark: areaLandmark || address,
        dietType: dietType,
        billingCycleType: billingCycleType,
      });
      if (res.data?.messId) {
        localStorage.setItem("messkhata_active_owner_mess_id", res.data.messId);
        const allPortions = slots.flatMap((slot) => {
          const portions = getPortionsForSlot(slot);
          return portions.map((p) => ({
            slotName: slot.name,
            name: p.name,
            pricePaise: rupeesToPaise(p.priceRupees),
            isDefault: p.isDefault,
            isCustom: p.isCustom,
          }));
        });
        await saveMessPortionsAction({
          messId: res.data.messId,
          portions: allPortions,
        });
        await saveMessSlotsAction({
          messId: res.data.messId,
          slots: slots.map((s) => ({
            name: s.name,
            startTime: s.startTime,
            endTime: s.endTime,
            cutoffType: s.cutoffType || "hours_before",
            cutoffTime: s.cutoffTime || (s.name.toLowerCase().includes("dinner") ? "17:30" : "10:30"),
            isActive: true,
          })),
        });
      }
    } catch (err) {
      console.warn("Mess publish notice:", err);
    } finally {
      setIsPublishing(false);
      router.push("/owner/kitchen");
    }
  };

  // STEP 1: Basics
  const [messName, setMessName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [slug, setSlug] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [areaLandmark, setAreaLandmark] = useState("");
  const [dietType, setDietType] = useState<"pure_veg" | "veg_nonveg">("pure_veg");

  // Quick Preset Configurations for Step 2
  const slotPresets = [
    {
      id: "preset-lunch",
      label: t("presetLunchOnly"),
      slots: [
        {
          id: "slot-lunch",
          name: t("lunch"),
          startTime: "12:30",
          endTime: "14:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "hours_before" as const,
          cutoffTime: "10:30",
          cutoffHours: 2,
        },
      ],
    },
    {
      id: "preset-dinner",
      label: t("presetDinnerOnly"),
      slots: [
        {
          id: "slot-dinner",
          name: t("dinner"),
          startTime: "19:30",
          endTime: "21:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "hours_before" as const,
          cutoffTime: "17:30",
          cutoffHours: 2,
        },
      ],
    },
    {
      id: "preset-lunch-dinner",
      label: t("presetLunchDinner"),
      slots: [
        {
          id: "slot-lunch",
          name: t("lunch"),
          startTime: "12:30",
          endTime: "14:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "hours_before" as const,
          cutoffTime: "10:30",
          cutoffHours: 2,
        },
        {
          id: "slot-dinner",
          name: t("dinner"),
          startTime: "19:30",
          endTime: "21:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "hours_before" as const,
          cutoffTime: "17:30",
          cutoffHours: 2,
        },
      ],
    },
    {
      id: "preset-morning-lunch-dinner",
      label: t("presetThreeSlots"),
      slots: [
        {
          id: "slot-morning",
          name: t("morningBreakfast"),
          startTime: "07:30",
          endTime: "09:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "previous_day_time" as const,
          cutoffTime: "22:00",
          cutoffHours: 1,
        },
        {
          id: "slot-lunch",
          name: t("lunch"),
          startTime: "12:30",
          endTime: "14:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "hours_before" as const,
          cutoffTime: "10:30",
          cutoffHours: 2,
        },
        {
          id: "slot-dinner",
          name: t("dinner"),
          startTime: "19:30",
          endTime: "21:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "hours_before" as const,
          cutoffTime: "17:30",
          cutoffHours: 2,
        },
      ],
    },
  ];

  const commonSlotNames = [t("morningBreakfast"), t("lunch"), t("eveningSnacks"), t("dinner")];

  // STEP 2: Schedule (Slots)
  const [slots, setSlots] = useState<MealSlotInput[]>([
    {
      id: "slot-lunch",
      name: "Lunch",
      startTime: "12:30",
      endTime: "14:30",
      openWeekdays: [1, 2, 3, 4, 5, 6, 0],
      cutoffType: "hours_before",
      cutoffTime: "10:30",
      cutoffHours: 2,
    },
    {
      id: "slot-dinner",
      name: "Dinner",
      startTime: "19:30",
      endTime: "21:30",
      openWeekdays: [1, 2, 3, 4, 5, 6, 0],
      cutoffType: "hours_before",
      cutoffTime: "17:30",
      cutoffHours: 2,
    },
  ]);

  // STEP 3: Portions & Prices (per slot)
  const [slotPortionsMap, setSlotPortionsMap] = useState<Record<string, SetupPortion[]>>({
    "slot-lunch": [
      { name: "Half Diet", priceRupees: "60", pricePaise: 6000, isDefault: false, isCustom: false },
      { name: "Full Diet", priceRupees: "80", pricePaise: 8000, isDefault: true, isCustom: false },
    ],
    "slot-dinner": [
      { name: "Half Diet", priceRupees: "60", pricePaise: 6000, isDefault: false, isCustom: false },
      { name: "Full Diet", priceRupees: "80", pricePaise: 8000, isDefault: true, isCustom: false },
    ],
  });

  const getPortionsForSlot = (slot: MealSlotInput): SetupPortion[] => {
    const key = slot.id || slot.name;
    if (key && slotPortionsMap[key]) return slotPortionsMap[key];
    const lower = slot.name.toLowerCase();
    if (lower.includes("dinner") && slotPortionsMap["slot-dinner"]) return slotPortionsMap["slot-dinner"];
    if (lower.includes("lunch") && slotPortionsMap["slot-lunch"]) return slotPortionsMap["slot-lunch"];
    return [
      { name: "Half Diet", priceRupees: "60", pricePaise: 6000, isDefault: false, isCustom: false },
      { name: "Full Diet", priceRupees: "80", pricePaise: 8000, isDefault: true, isCustom: false },
    ];
  };

  const updatePortionsForSlot = (slotKey: string, updated: SetupPortion[]) => {
    setSlotPortionsMap((prev) => ({
      ...prev,
      [slotKey]: updated,
    }));
  };

  // STEP 4: Plans
  const [enablePayPerMeal, setEnablePayPerMeal] = useState(true);
  const [enableWeekly, setEnableWeekly] = useState(false);
  const [weeklyPriceRupees, setWeeklyPriceRupees] = useState("750");

  const [enableMonthly, setEnableMonthly] = useState(true);
  const [monthlyPriceRupees, setMonthlyPriceRupees] = useState("2800");
  const [enableMonthlySkipCredit, setEnableMonthlySkipCredit] = useState(true);
  const [monthlyCreditPerSkipRupees, setMonthlyCreditPerSkipRupees] = useState("40");
  const [monthlyMaxSkips, setMonthlyMaxSkips] = useState("6");

  // STEP 5: Rules & Cutoffs
  const [lunchCutoffOption, setLunchCutoffOption] = useState<"2_hours" | "previous_day">("2_hours");
  const [dinnerCutoffOption, setDinnerCutoffOption] = useState<"2_hours" | "previous_day">("2_hours");
  const [walkInMode, setWalkInMode] = useState(false);
  const [allowPause, setAllowPause] = useState(true);
  const [billingCycleType, setBillingCycleType] = useState<"calendar_first" | "joining_anniversary">("calendar_first");
  const [upiId, setUpiId] = useState("");

  // Auto-generate join code helper
  const handleRegenerateCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let newCode = "";
    for (let i = 0; i < 6; i++) {
      newCode += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setJoinCode(newCode);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  // Auto-generate slug from name
  useEffect(() => {
    const clean = messName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (clean) setSlug(clean);
  }, [messName]);

  // Toggle weekday for slot
  const toggleSlotWeekday = (slotIndex: number, day: number) => {
    setSlots((prev) => {
      const updated = [...prev];
      const currentDays = updated[slotIndex].openWeekdays;
      if (currentDays.includes(day)) {
        if (currentDays.length === 1) return prev; // Keep at least 1 day
        updated[slotIndex].openWeekdays = currentDays.filter((d) => d !== day);
      } else {
        updated[slotIndex].openWeekdays = [...currentDays, day];
      }
      return updated;
    });
  };

  // Add Custom Slot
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
        id: `slot-${Date.now()}`,
        name: newName,
        startTime: newStart,
        endTime: newEnd,
        openWeekdays: [1, 2, 3, 4, 5, 6, 0],
        cutoffType: newCutoffType,
        cutoffTime: newCutoff,
        cutoffHours: 1,
      },
    ]);
  };

  // Remove Slot (safely prevented when only 1 active slot remains)
  const handleRemoveSlot = (index: number) => {
    if (slots.length <= 1) return;
    setSlots((prev) => prev.filter((_, i) => i !== index));
  };

  // Validate current step before proceeding
  const handleNextStep = () => {
    setValidationError("");

    if (currentStep === 1) {
      if (!messName.trim()) {
        setValidationError("Please enter your mess name.");
        return;
      }
      if (!address.trim()) {
        setValidationError("Please enter the mess area or address.");
        return;
      }
      if (!phone.trim() || phone.length < 10) {
        setValidationError("Please enter a valid 10-digit contact phone.");
        return;
      }
    }

    if (currentStep === 2) {
      if (slots.length === 0) {
        setValidationError("Please configure at least one active meal slot.");
        return;
      }
      const overlapCheck = validateNoSlotOverlaps(slots);
      if (!overlapCheck.isValid) {
        setValidationError(overlapCheck.conflictMessage || "Slot times overlap.");
        return;
      }
    }

    if (currentStep === 3) {
      for (const slot of slots) {
        const portions = getPortionsForSlot(slot);
        const portionsPayload = portions.map((p) => ({
          name: p.name,
          pricePaise: rupeesToPaise(p.priceRupees),
          isDefault: p.isDefault,
        }));
        const check = validatePortionPrices(portionsPayload);
        if (!check.isValid) {
          setValidationError(`${slot.name}: ${check.error || "Invalid portion prices."}`);
          return;
        }
      }
    }

    if (currentStep === 4) {
      if (!enablePayPerMeal && !enableWeekly && !enableMonthly) {
        setValidationError("Please select at least one active billing plan style.");
        return;
      }
    }

    if (currentStep < 5) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      // Step 5 -> Review & Publish state
      setIsPublished(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrevStep = () => {
    setValidationError("");
    if (isPublished) {
      setIsPublished(false);
    } else if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (isCheckingOwner) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-3 border-[#0F5132] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-[#475467] animate-pulse">Checking kitchen setup status...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="hover:opacity-90">
              <MessKhataLogo size="sm" withBadge />
            </Link>
            <div className="h-4 w-[1px] bg-[#E4E7EC] hidden sm:block" />
            <span className="text-xs font-bold text-[#0F5132] hidden sm:inline-flex items-center gap-1.5 bg-[#ECFDF3] px-2.5 py-0.5 rounded-full border border-[#A7F3D0]">
              <Sparkles className="w-3.5 h-3.5" />
              {t("ownerMessSetupWizard")}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsQrModalOpen(true)}
              leftIcon={<QrCode className="w-3.5 h-3.5 text-[#0F5132]" />}
              className="whitespace-nowrap text-xs px-2.5 sm:px-3"
            >
              {t("printQr")}
            </Button>
            <Link href="/owner/settings">
              <Button variant="ghost" size="sm" leftIcon={<Sliders className="w-3.5 h-3.5" />} className="px-2 sm:px-3">
                <span className="hidden xs:inline">{t("navSettings").split(" ")[0]}</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Sticky Step Progress Header (< 768px) */}
      <div className="md:hidden sticky top-[57px] z-30 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC] px-4 py-2.5 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold font-numeric text-[#0F5132]">
            {t("stepOf")} {currentStep} / 5
          </span>
          <span className="text-xs text-[#667085] ml-1.5">
            • {steps[currentStep - 1]?.title}
          </span>
        </div>
        <div className="flex gap-1">
          {steps.map((s) => (
            <div
              key={s.id}
              className={cn(
                "w-5 h-1.5 rounded-full transition-all",
                s.id === currentStep
                  ? "bg-[#0F5132]"
                  : s.id < currentStep
                  ? "bg-[#A7F3D0]"
                  : "bg-[#EAECF0]"
              )}
            />
          ))}
        </div>
      </div>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 pb-28 md:pb-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* ========================================================= */}
          {/* DESKTOP LEFT VERTICAL STEPPER (>= 768px)                  */}
          {/* ========================================================= */}
          <aside className="hidden md:block md:col-span-4 lg:col-span-3 sticky top-20">
            <Card elevated className="p-4 space-y-1">
              <div className="px-3 py-2 border-b border-[#F2F4F7] mb-2">
                <h3 className="text-xs font-bold text-[#667085] uppercase tracking-wider">
                  {t("setupProgress")}
                </h3>
                <p className="text-xs font-bold text-[#101828] mt-0.5">
                  {isPublished ? t("readyToPublish") : `${currentStep} ${t("stepOfFiveCompleted")}`}
                </p>
              </div>

              {steps.map((step) => {
                const Icon = step.icon;
                const isCurrent = currentStep === step.id && !isPublished;
                const isDone = currentStep > step.id || isPublished;

                return (
                  <button
                    key={step.id}
                    onClick={() => {
                      setIsPublished(false);
                      setCurrentStep(step.id);
                    }}
                    className={cn(
                      "w-full flex items-start gap-3 p-2.5 rounded-lg text-left transition-all",
                      isCurrent
                        ? "bg-[#ECFDF3] border border-[#A7F3D0] shadow-xs"
                        : "hover:bg-[#F9FAFB]"
                    )}
                  >
                    <div
                      className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold transition-colors mt-0.5",
                        isDone
                          ? "bg-[#0F5132] text-white"
                          : isCurrent
                          ? "bg-[#0F5132] text-white"
                          : "bg-[#F2F4F7] text-[#667085]"
                      )}
                    >
                      {isDone ? <Check className="w-4 h-4 text-white" /> : step.id}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "text-xs font-bold leading-tight",
                          isCurrent ? "text-[#0F5132]" : "text-[#101828]"
                        )}
                      >
                        {step.title}
                      </p>
                      <p className="text-[11px] text-[#667085] truncate leading-normal mt-0.5">
                        {step.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}

              <div className="pt-3 border-t border-[#F2F4F7] mt-3">
                <Button
                  variant="outline-emerald"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => setIsQrModalOpen(true)}
                  leftIcon={<QrCode className="w-3.5 h-3.5" />}
                >
                  {t("printQrStandee")}
                </Button>
              </div>
            </Card>
          </aside>

          {/* ========================================================= */}
          {/* STEP FORM CANVAS                                          */}
          {/* ========================================================= */}
          <div className="md:col-span-8 lg:col-span-9 space-y-5">
            {validationError && (
              <Alert variant="danger" onDismiss={() => setValidationError("")}>
                {validationError}
              </Alert>
            )}

            {savedNotice && (
              <Alert variant="success" onDismiss={() => setSavedNotice(false)}>
                New 6-character Join Code generated: {joinCode}
              </Alert>
            )}

            {/* ------------------------------------------------------- */}
            {/* STEP 1: BASICS                                          */}
            {/* ------------------------------------------------------- */}
            {currentStep === 1 && !isPublished && (
              <Card elevated className="p-5 sm:p-7 space-y-6">
                <div>
                  <Badge variant="emerald" size="sm" className="mb-1">
                    {t("stepOf")} 1 / 5
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                    {t("step1Heading")}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                    {t("step1Subheading")}
                  </p>
                </div>

                <div className="space-y-4">
                  <Input
                    label={t("messNameLabel")}
                    placeholder={t("messNamePlaceholder")}
                    value={messName}
                    onChange={(e) => setMessName(e.target.value)}
                    required
                  />

                  <Input
                    label={t("messLocationLabel")}
                    placeholder={t("messLocationPlaceholder")}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />

                  <Input
                    label={t("ownerContactPhoneLabel")}
                    placeholder="98220 12345"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    leftIcon={<span className="text-xs font-bold font-numeric">+91</span>}
                    required
                  />

                  {/* 6-Character Join Code & URL Preview */}
                  <div className="p-4 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold text-[#0F5132] uppercase tracking-wider block">
                        {t("studentQuickJoinCode")}
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-2xl font-black font-numeric text-[#0F5132] tracking-widest">
                          {joinCode}
                        </span>
                        <button
                          type="button"
                          onClick={handleRegenerateCode}
                          className="p-1.5 rounded-md hover:bg-[#D1FADF] text-[#0F5132] transition-colors"
                          title="Generate new random 6-character code"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#065F46] mt-1">
                        {t("directLink")}{" "}
                        <span className="font-mono underline">
                          messkhata.in/join/{slug}
                        </span>
                      </p>
                    </div>

                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => setIsQrModalOpen(true)}
                      leftIcon={<QrCode className="w-4 h-4" />}
                    >
                      {t("viewQrStandee")}
                    </Button>
                  </div>

                  {/* Public Discovery Toggle Card */}
                  <div className="p-4 bg-white border border-[#E4E7EC] rounded-xl space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#101828]">{t("listInStudentDiscovery")}</span>
                          <Badge variant={isPublic ? "emerald" : "neutral"} size="sm">
                            {isPublic ? t("publicBadge") : t("inviteOnlyBadge")}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-[#475467] mt-1 leading-relaxed">
                          {t("discoveryDescription")}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={isPublic}
                        onClick={() => setIsPublic(!isPublic)}
                        className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer shrink-0 mt-0.5 ${
                          isPublic ? "bg-[#0F5132]" : "bg-[#D0D5DD]"
                        }`}
                      >
                        <div
                          className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                            isPublic ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>

                    {isPublic && (
                      <div className="pt-2 border-t border-[#F2F4F7] grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in">
                        <Input
                          label={t("areaLandmarkLabel")}
                          placeholder="e.g. Near MIT ADT Gate 2, Pune"
                          value={areaLandmark}
                          onChange={(e) => setAreaLandmark(e.target.value)}
                        />
                        <div>
                          <label className="block text-xs font-bold text-[#344054] mb-1">{t("dietTypeLabel")}</label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setDietType("pure_veg")}
                              className={`py-2 text-xs font-bold rounded-lg border inline-flex items-center justify-center gap-1.5 ${
                                dietType === "pure_veg"
                                  ? "bg-[#0F5132] text-white border-[#0F5132]"
                                  : "bg-white text-[#344054] border-[#D0D5DD]"
                              }`}
                            >
                              <Leaf className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{t("pureVeg")}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDietType("veg_nonveg")}
                              className={`py-2 text-xs font-bold rounded-lg border inline-flex items-center justify-center gap-1.5 ${
                                dietType === "veg_nonveg"
                                  ? "bg-[#0F5132] text-white border-[#0F5132]"
                                  : "bg-white text-[#344054] border-[#D0D5DD]"
                              }`}
                            >
                              <Utensils className="w-3.5 h-3.5 text-amber-400" />
                              <span>{t("vegNonVeg")}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            )}

            {/* ------------------------------------------------------- */}
            {/* STEP 2: SCHEDULE                                        */}
            {/* ------------------------------------------------------- */}
            {currentStep === 2 && !isPublished && (
              <Card elevated className="p-5 sm:p-7 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <Badge variant="emerald" size="sm" className="mb-1">
                      {t("stepOf")} 2 / 5
                    </Badge>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                      {t("step2Heading")}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      {t("step2Subheading")}
                    </p>
                  </div>
                  <Button
                    variant="outline-emerald"
                    size="sm"
                    onClick={handleAddSlot}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    {t("addCustomSlot")}
                  </Button>
                </div>

                {/* Quick Schedule Presets */}
                <div className="p-3.5 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC] space-y-2">
                  <span className="text-[11px] font-bold text-[#475467] uppercase tracking-wider block">
                    {t("quickPresets")}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {slotPresets.map((preset) => {
                      const isActivePreset =
                        slots.length === preset.slots.length &&
                        slots.every((s, i) => s.name.toLowerCase() === preset.slots[i]?.name.toLowerCase());
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setSlots(preset.slots);
                            setValidationError("");
                          }}
                          className={cn(
                            "py-1.5 px-3 rounded-lg text-xs font-bold border transition-all text-center",
                            isActivePreset
                              ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                              : "bg-white text-[#344054] border-[#D0D5DD] hover:bg-[#F2F4F7]"
                          )}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4">
                  {slots.map((slot, index) => (
                    <div
                      key={slot.id || index}
                      className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-3.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-[#0F5132] text-white text-xs font-bold flex items-center justify-center shrink-0">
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
                              className="font-bold text-sm sm:text-base text-[#101828] border-b border-transparent hover:border-[#D0D5DD] focus:border-[#0F5132] focus:outline-none px-1"
                            />
                          </div>
                          {/* Common Slot Name Chips */}
                          <div className="flex flex-wrap gap-1.5 pl-8">
                            {commonSlotNames.map((commonName) => (
                              <button
                                key={commonName}
                                type="button"
                                onClick={() => {
                                  const newSlots = [...slots];
                                  newSlots[index].name = commonName;
                                  if (commonName.toLowerCase().includes("morning") || commonName.toLowerCase().includes("breakfast") || commonName.includes("सुबह") || commonName.includes("सकाळ")) {
                                    newSlots[index].startTime = "07:30";
                                    newSlots[index].endTime = "09:30";
                                    newSlots[index].cutoffTime = "22:00";
                                    newSlots[index].cutoffType = "previous_day_time";
                                  } else if (commonName.toLowerCase().includes("dinner") || commonName.includes("रात") || commonName.includes("रात्र")) {
                                    newSlots[index].startTime = "19:30";
                                    newSlots[index].endTime = "21:30";
                                    newSlots[index].cutoffTime = "17:30";
                                    newSlots[index].cutoffType = "hours_before";
                                  } else if (commonName.toLowerCase().includes("snack") || commonName.includes("शाम") || commonName.includes("संध्याकाळ")) {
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
                                  "px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors",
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
                        {slots.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(index)}
                            className="p-1.5 text-[#667085] hover:text-[#B42318] hover:bg-[#FEF3F2] rounded-md transition-colors shrink-0"
                            title="Remove slot"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Start / End Time pickers (12-hour AM/PM format) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                      {/* 7-Day Toggle Grid */}
                      <div>
                        <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                          {t("openWeekdays")}
                        </label>
                        <div className="grid grid-cols-7 gap-1 sm:gap-2">
                          {weekdays.map((w) => {
                            const isSelected = slot.openWeekdays.includes(w.day);
                            return (
                              <button
                                key={w.day}
                                type="button"
                                onClick={() => toggleSlotWeekday(index, w.day)}
                                className={cn(
                                  "py-2 text-xs font-bold rounded-lg border transition-all text-center",
                                  isSelected
                                    ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                                    : "bg-white text-[#667085] border-[#D0D5DD] hover:bg-[#F2F4F7]"
                                )}
                              >
                                {w.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* ------------------------------------------------------- */}
            {/* STEP 3: PORTIONS & PRICES                               */}
            {/* ------------------------------------------------------- */}
            {currentStep === 3 && !isPublished && (
              <Card elevated className="p-5 sm:p-7 space-y-6">
                <div>
                  <Badge variant="emerald" size="sm" className="mb-1">
                    {t("stepOf")} 3 / 5
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                    {t("step3Heading")}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                    {t("step3Subheading")}
                  </p>
                </div>

                {/* Dynamically Render Portions for Each Slot */}
                <div className="space-y-6">
                  {slots.map((slot) => {
                    const slotKey = slot.id || slot.name;
                    const currentPortions = getPortionsForSlot(slot);
                    return (
                      <div
                        key={slotKey}
                        className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-2">
                          <h3 className="text-sm font-bold text-[#101828] flex items-center gap-1.5">
                            <span>{slot.name} {t("slotPortionsHeading")}</span>
                            <Badge variant="neutral" size="sm">
                              {formatTime12h(slot.startTime)} - {formatTime12h(slot.endTime)}
                            </Badge>
                          </h3>
                        </div>

                        {/* Primary Diets */}
                        <div className="space-y-2.5">
                          <span className="text-[11px] font-bold text-[#475467] uppercase tracking-wider block">
                            {t("primaryDietPortions")}
                          </span>
                          {currentPortions.filter((p) => !p.isCustom).map((p, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-3 p-3 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB]"
                            >
                              <div className="flex-1">
                                <Input
                                  placeholder={t("portionNamePlaceholder")}
                                  value={p.name}
                                  onChange={(e) => {
                                    const updated = currentPortions.map((item) =>
                                      item === p ? { ...item, name: e.target.value } : item
                                    );
                                    updatePortionsForSlot(slotKey, updated);
                                  }}
                                />
                              </div>
                              <div className="w-32">
                                <Input
                                  placeholder={t("pricePlaceholder")}
                                  value={p.priceRupees}
                                  onChange={(e) => {
                                    const updated = currentPortions.map((item) =>
                                      item === p
                                        ? {
                                            ...item,
                                            priceRupees: e.target.value,
                                            pricePaise: rupeesToPaise(e.target.value),
                                          }
                                        : item
                                    );
                                    updatePortionsForSlot(slotKey, updated);
                                  }}
                                  leftIcon={<span className="font-bold text-xs">₹</span>}
                                  isMono
                                />
                              </div>
                              <label className="flex items-center gap-1.5 text-xs text-[#344054] cursor-pointer shrink-0">
                                <input
                                  type="radio"
                                  name={`default_portion_${slotKey}`}
                                  checked={p.isDefault}
                                  onChange={() => {
                                    const updated = currentPortions.map((item) => ({
                                      ...item,
                                      isDefault: item === p,
                                    }));
                                    updatePortionsForSlot(slotKey, updated);
                                  }}
                                  className="text-[#0F5132] focus:ring-[#0F5132]"
                                />
                                <span className="font-medium">{t("defaultBadge")}</span>
                              </label>
                            </div>
                          ))}
                        </div>

                        {/* Custom Special Thalis */}
                        <div className="space-y-2.5 pt-3 border-t border-[#F2F4F7]">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-bold text-[#0F5132] uppercase tracking-wider block">
                                {t("customSpecialHeading")}
                              </span>
                              <p className="text-[11px] text-[#667085]">
                                {t("customSpecialSub")}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline-emerald"
                              size="sm"
                              onClick={() => {
                                const newCustom: SetupPortion = {
                                  name: "Special Thali",
                                  priceRupees: "120",
                                  pricePaise: 12000,
                                  isDefault: false,
                                  isCustom: true,
                                  note: "Special meal option",
                                };
                                updatePortionsForSlot(slotKey, [...currentPortions, newCustom]);
                              }}
                              className="text-xs shrink-0 self-start sm:self-auto"
                            >
                              {t("addCustomOption")}
                            </Button>
                          </div>

                          {currentPortions.filter((p) => p.isCustom).map((p, cIdx) => (
                            <div
                              key={cIdx}
                              className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 p-3 rounded-lg border border-[#A7F3D0] bg-[#ECFDF3]/40"
                            >
                              <div className="flex-1 w-full">
                                <Input
                                  placeholder={t("portionNamePlaceholder")}
                                  value={p.name}
                                  onChange={(e) => {
                                    const updated = currentPortions.map((item) =>
                                      item === p ? { ...item, name: e.target.value } : item
                                    );
                                    updatePortionsForSlot(slotKey, updated);
                                  }}
                                />
                              </div>
                              <div className="w-full sm:w-32">
                                <Input
                                  placeholder={t("pricePlaceholder")}
                                  value={p.priceRupees}
                                  onChange={(e) => {
                                    const updated = currentPortions.map((item) =>
                                      item === p
                                        ? {
                                            ...item,
                                            priceRupees: e.target.value,
                                            pricePaise: rupeesToPaise(e.target.value),
                                          }
                                        : item
                                    );
                                    updatePortionsForSlot(slotKey, updated);
                                  }}
                                  leftIcon={<span className="font-bold text-xs">₹</span>}
                                  isMono
                                />
                              </div>
                              <div className="flex-1 w-full">
                                <Input
                                  placeholder={t("shortNotePlaceholder")}
                                  value={p.note || ""}
                                  onChange={(e) => {
                                    const updated = currentPortions.map((item) =>
                                      item === p ? { ...item, note: e.target.value } : item
                                    );
                                    updatePortionsForSlot(slotKey, updated);
                                  }}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  updatePortionsForSlot(
                                    slotKey,
                                    currentPortions.filter((item) => item !== p)
                                  );
                                }}
                                className="p-2 text-[#B42318] hover:bg-[#FEF3F2] rounded-lg transition-colors shrink-0 self-end sm:self-auto"
                                title="Delete custom option"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            {/* ------------------------------------------------------- */}
            {/* STEP 4: PLANS                                           */}
            {/* ------------------------------------------------------- */}
            {currentStep === 4 && !isPublished && (
              <Card elevated className="p-5 sm:p-7 space-y-6">
                <div>
                  <Badge variant="emerald" size="sm" className="mb-1">
                    {t("stepOf")} 4 / 5
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                    {t("step4Heading")}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                    {t("step4Subheading")}
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Plan 1: Pay-Per-Meal */}
                  <div
                    onClick={() => setEnablePayPerMeal(!enablePayPerMeal)}
                    className={cn(
                      "p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3",
                      enablePayPerMeal
                        ? "border-[#0F5132] bg-[#ECFDF3]/40 ring-1 ring-[#0F5132]"
                        : "border-[#E4E7EC] bg-white hover:border-[#98A2B3]"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={enablePayPerMeal}
                      onChange={() => {}}
                      className="w-4 h-4 rounded text-[#0F5132] mt-0.5"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-[#101828]">
                          {t("payPerMealHeading")}
                        </h4>
                        <Badge variant="emerald" size="sm">
                          {t("mostFlexible")}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#475467] mt-1">
                        {t("payPerMealDesc")}
                      </p>
                    </div>
                  </div>

                  {/* Plan 2: Monthly Flat */}
                  <div
                    className={cn(
                      "p-4 rounded-xl border transition-all space-y-3",
                      enableMonthly
                        ? "border-[#0F5132] bg-[#ECFDF3]/30 ring-1 ring-[#0F5132]"
                        : "border-[#E4E7EC] bg-white"
                    )}
                  >
                    <div
                      onClick={() => setEnableMonthly(!enableMonthly)}
                      className="flex items-start gap-3 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={enableMonthly}
                        onChange={() => {}}
                        className="w-4 h-4 rounded text-[#0F5132] mt-0.5"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-[#101828]">
                            {t("monthlyFlatHeading")}
                          </h4>
                          <Badge variant="amber" size="sm">
                            {t("predictableRevenue")}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#475467] mt-1">
                          {t("monthlyFlatDesc")}
                        </p>
                      </div>
                    </div>

                    {enableMonthly && (
                      <div className="pt-2 pl-7 space-y-3 border-t border-[#A7F3D0]/60">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label={t("monthlyPackagePriceLabel")}
                            value={monthlyPriceRupees}
                            onChange={(e) => setMonthlyPriceRupees(e.target.value)}
                            leftIcon={<span className="font-bold text-xs">₹</span>}
                            isMono
                          />
                        </div>

                        {/* Skip Credit Rule */}
                        <div className="p-3 bg-white border border-[#E4E7EC] rounded-lg space-y-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={enableMonthlySkipCredit}
                              onChange={(e) => setEnableMonthlySkipCredit(e.target.checked)}
                              className="w-4 h-4 rounded text-[#0F5132]"
                            />
                            <span className="text-xs font-bold text-[#101828]">
                              {t("enableSkipCredit")}
                            </span>
                          </label>

                          {enableMonthlySkipCredit && (
                            <div className="grid grid-cols-2 gap-3 pt-1">
                              <Input
                                label={t("creditPerSkipLabel")}
                                value={monthlyCreditPerSkipRupees}
                                onChange={(e) => setMonthlyCreditPerSkipRupees(e.target.value)}
                                isMono
                              />
                              <Input
                                label={t("maxSkipsCreditedLabel")}
                                value={monthlyMaxSkips}
                                onChange={(e) => setMonthlyMaxSkips(e.target.value)}
                                isMono
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            )}

            {/* ------------------------------------------------------- */}
            {/* STEP 5: RULES & CUTOFFS                                 */}
            {/* ------------------------------------------------------- */}
            {currentStep === 5 && !isPublished && (
              <Card elevated className="p-5 sm:p-7 space-y-6">
                <div>
                  <Badge variant="emerald" size="sm" className="mb-1">
                    {t("stepOf")} 5 / 5
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                    {t("step5Heading")}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                    {t("step5Subheading")}
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Dynamic Slot Cutoff Rules */}
                  {slots.map((slot, index) => {
                    const defaultCutoff = slot.name.toLowerCase().includes("dinner") || slot.name.includes("रात") || slot.name.includes("रात्र") ? "17:30" : "10:30";
                    const currentCutoff = slot.cutoffTime || defaultCutoff;
                    const isPrevDay = slot.cutoffType === "previous_day_time";

                    return (
                      <div
                        key={slot.id || index}
                        className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[#F2F4F7] pb-2">
                          <div>
                            <span className="font-bold text-sm text-[#101828]">
                              {slot.name} {t("skipCutoffRuleSuffix")}
                            </span>
                            <p className="text-xs text-[#667085]">
                              {t("servingPrefix")} {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                            </p>
                          </div>
                          <Badge variant="neutral" size="sm">
                            {isPrevDay ? t("previousDayCutoffBadge") : t("sameDayCutoffBadge")}
                          </Badge>
                        </div>

                        {/* Day Selector Pill Buttons */}
                        <div>
                          <label className="text-xs font-bold text-[#344054] block mb-1.5">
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
                              {t("sameDayOption")}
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
                              {t("previousDayOption")}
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
                              {t("studentsMustSkipBefore")} {formatTime12h(currentCutoff)} IST {isPrevDay ? t("onThePreviousDay") : t("onTheSameDay")}.
                            </span>
                            <p className="text-[11px] text-[#475467] mt-0.5">
                              {t("afterCutoffLockedDesc")}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Walk-in Mode Toggle */}
                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-[#101828]">
                        {t("walkInGuestHeading")}
                      </h4>
                      <p className="text-xs text-[#475467] mt-0.5">
                        {t("walkInGuestDesc")}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={walkInMode}
                      onChange={(e) => setWalkInMode(e.target.checked)}
                      className="w-5 h-5 rounded text-[#0F5132] mt-0.5 cursor-pointer"
                    />
                  </div>

                  {/* Self Pause Toggle */}
                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-[#101828]">
                        {t("allowSelfPauseHeading")}
                      </h4>
                      <p className="text-xs text-[#475467] mt-0.5">
                        {t("allowSelfPauseDesc")}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowPause}
                      onChange={(e) => setAllowPause(e.target.checked)}
                      className="w-5 h-5 rounded text-[#0F5132] mt-0.5 cursor-pointer"
                    />
                  </div>

                  {/* Monthly Billing & Reminder Rule */}
                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-[#101828]">
                        {t("billingCycleRuleTitle")}
                      </h4>
                      <p className="text-xs text-[#475467] mt-0.5">
                        {t("billingCycleRuleSubtitle")}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {/* Option 1: calendar_first */}
                      <button
                        type="button"
                        onClick={() => setBillingCycleType("calendar_first")}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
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
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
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
                  </div>

                  {/* UPI ID for Customer Payments */}
                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-2">
                    <label className="text-xs font-bold text-[#101828] block">
                      {t("ownerUpiIdLabel")}
                    </label>
                    <Input
                      placeholder="e.g. yourname@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      leftIcon={<IndianRupee className="w-4 h-4 text-[#0F5132]" />}
                      isMono
                      hint={t("ownerUpiIdHint")}
                    />
                  </div>
                </div>
              </Card>
            )}

            {/* ------------------------------------------------------- */}
            {/* REVIEW & PUBLISH SCREEN                                 */}
            {/* ------------------------------------------------------- */}
            {isPublished && (
              <Card elevated className="p-6 sm:p-8 space-y-6 animate-in fade-in">
                <div className="text-center max-w-lg mx-auto space-y-1.5">
                  <div className="w-12 h-12 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] mx-auto shadow-sm">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#101828]">
                    {t("configReview")}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467]">
                    {t("configReviewDesc")}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <span className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                      {t("stepBasicsTitle")}
                    </span>
                    <p className="font-bold text-sm text-[#101828]">{messName}</p>
                    <p className="text-[#475467]">{address}</p>
                    <p className="font-numeric font-bold text-[#101828]">
                      {t("studentQuickJoinCode")}: <span className="text-[#0F5132]">{joinCode}</span>
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <span className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                      {t("stepScheduleTitle")} &amp; {t("stepPortionsTitle")}
                    </span>
                    {slots.map((s) => {
                      const portions = getPortionsForSlot(s);
                      const half = portions.find(p => !p.isCustom && p.name.toLowerCase().includes("half"))?.priceRupees || "60";
                      const full = portions.find(p => !p.isCustom && p.name.toLowerCase().includes("full"))?.priceRupees || "80";
                      const customs = portions.filter(p => p.isCustom);
                      return (
                        <div key={s.id || s.name} className="space-y-0.5">
                          <p className="font-semibold text-[#101828]">
                            {s.name}: ₹{half} / ₹{full} ({formatTime12h(s.startTime)} – {formatTime12h(s.endTime)})
                          </p>
                          {customs.length > 0 && (
                            <p className="text-[11px] text-[#0F5132] font-medium">
                              {t("customSpecialsPrefix")} {customs.map(c => `${c.name} (₹${c.priceRupees})`).join(", ")}
                            </p>
                          )}
                        </div>
                      );
                    })}
                    <p className="text-[#667085] pt-0.5">{t("openDaysWeek")}</p>
                  </div>

                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <span className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                      {t("stepPlansTitle")}
                    </span>
                    {enablePayPerMeal && <p className="font-medium">• {t("payPerMealHeading")}</p>}
                    {enableMonthly && (
                      <p className="font-medium font-numeric">
                        • {t("monthlyFlatHeading")} ₹{monthlyPriceRupees}
                      </p>
                    )}
                  </div>

                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <span className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                      {t("stepRulesTitle")}
                    </span>
                    {slots.map((s) => (
                      <p key={s.id || s.name} className="font-numeric">
                        {s.name}: {formatTime12h(s.cutoffTime || (s.name.toLowerCase().includes("dinner") || s.name.includes("रात") ? "17:30" : "10:30"))} IST ({s.cutoffType === "previous_day_time" ? t("previousDayOption") : t("sameDayOption")})
                      </p>
                    ))}
                    <p className="font-mono text-[#0F5132]">UPI: {upiId || "Not set"}</p>
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => setIsPublished(false)}
                    className="w-full sm:w-auto"
                  >
                    {t("editRules")}
                  </Button>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full sm:w-auto"
                      isLoading={isPublishing}
                      onClick={handlePublishMess}
                      leftIcon={<ShieldCheck className="w-5 h-5" />}
                    >
                      {t("publishMessAndActivate")}
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            {/* Desktop Navigation Action Buttons */}
            {!isPublished && (
              <div className="hidden md:flex items-center justify-between pt-2">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={handlePrevStep}
                  disabled={currentStep === 1}
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                >
                  {t("previousStep")}
                </Button>

                <Button
                  variant="primary"
                  size="md"
                  onClick={handleNextStep}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {currentStep === 5 ? t("reviewAndFinish") : t("saveAndContinue")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ========================================================= */}
      {/* MOBILE STICKY BOTTOM ACTION BAR (< 768px)                 */}
      {/* ========================================================= */}
      {!isPublished && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E7EC] p-3 safe-bottom shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              size="md"
              onClick={handlePrevStep}
              disabled={currentStep === 1}
              className="px-3"
            >
              {t("back")}
            </Button>

            <Button
              variant="primary"
              size="md"
              className="flex-1"
              onClick={handleNextStep}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {currentStep === 5 ? t("reviewAndFinish") : t("saveAndContinue")}
            </Button>
          </div>
        </div>
      )}

      {/* Printable QR Standee Modal */}
      <QrStandeeModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        messName={messName}
        slug={slug}
        joinCode={joinCode}
        address={address}
        phone={phone}
      />
    </div>
  );
}
