"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

const STEPS = [
  { id: 1, title: "Basics", subtitle: "Name, address & QR standee", icon: Building2 },
  { id: 2, title: "Schedule", subtitle: "Meal slots & 7-day timings", icon: CalendarDays },
  { id: 3, title: "Portions & Rates", subtitle: "Half and Full plate pricing", icon: IndianRupee },
  { id: 4, title: "Billing Plans", subtitle: "Pay-per-meal or monthly flat", icon: Layers },
  { id: 5, title: "Rules & Cutoffs", subtitle: "Skip cutoff, pause & UPI ID", icon: Clock },
];

const WEEKDAYS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

export default function OwnerSetupWizard() {
  const router = useRouter();
  const { t } = useLanguage();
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
  const SLOT_PRESETS = [
    {
      id: "preset-lunch",
      label: "Lunch Only",
      slots: [
        {
          id: "slot-lunch",
          name: "Lunch",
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
      label: "Dinner Only",
      slots: [
        {
          id: "slot-dinner",
          name: "Dinner",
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
      label: "Lunch & Dinner",
      slots: [
        {
          id: "slot-lunch",
          name: "Lunch",
          startTime: "12:30",
          endTime: "14:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "hours_before" as const,
          cutoffTime: "10:30",
          cutoffHours: 2,
        },
        {
          id: "slot-dinner",
          name: "Dinner",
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
      label: "Morning, Lunch & Dinner",
      slots: [
        {
          id: "slot-morning",
          name: "Breakfast / Morning",
          startTime: "07:30",
          endTime: "09:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "previous_day_time" as const,
          cutoffTime: "22:00",
          cutoffHours: 1,
        },
        {
          id: "slot-lunch",
          name: "Lunch",
          startTime: "12:30",
          endTime: "14:30",
          openWeekdays: [1, 2, 3, 4, 5, 6, 0],
          cutoffType: "hours_before" as const,
          cutoffTime: "10:30",
          cutoffHours: 2,
        },
        {
          id: "slot-dinner",
          name: "Dinner",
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

  const COMMON_SLOT_NAMES = ["Breakfast / Morning", "Lunch", "Evening Snacks", "Dinner"];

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
              Owner Mess Setup Wizard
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
              <span className="hidden sm:inline">Print </span>QR
            </Button>
            <Link href="/owner/settings">
              <Button variant="ghost" size="sm" leftIcon={<Sliders className="w-3.5 h-3.5" />} className="px-2 sm:px-3">
                <span className="hidden xs:inline">Settings</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Sticky Step Progress Header (< 768px) */}
      <div className="md:hidden sticky top-[57px] z-30 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC] px-4 py-2.5 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold font-numeric text-[#0F5132]">
            Step {currentStep} of 5
          </span>
          <span className="text-xs text-[#667085] ml-1.5">
            • {STEPS[currentStep - 1].title}
          </span>
        </div>
        <div className="flex gap-1">
          {STEPS.map((s) => (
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
                  Setup Progress
                </h3>
                <p className="text-xs font-bold text-[#101828] mt-0.5">
                  {isPublished ? "Ready to Publish" : `${currentStep} of 5 Completed`}
                </p>
              </div>

              {STEPS.map((step) => {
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
                  Print QR Standee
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
                    Step 1 of 5
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                    Mess Basics &amp; Quick Join
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                    Your unique mess identifier, address, and printable QR standee for hostel dining tables.
                  </p>
                </div>

                <div className="space-y-4">
                  <Input
                    label="Mess / Tiffin Name"
                    placeholder="e.g. Sai Krupa Tiffin & Mess"
                    value={messName}
                    onChange={(e) => setMessName(e.target.value)}
                    required
                  />

                  <Input
                    label="Mess Location / Campus Area"
                    placeholder="e.g. Lane 4, Near MIT World Peace University, Kothrud, Pune"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />

                  <Input
                    label="Owner Contact Phone (WhatsApp)"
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
                        Student Quick-Join Code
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
                        Direct Link:{" "}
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
                      View QR Standee
                    </Button>
                  </div>

                  {/* Public Discovery Toggle Card */}
                  <div className="p-4 bg-white border border-[#E4E7EC] rounded-xl space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#101828]">List my mess in student discovery</span>
                          <Badge variant={isPublic ? "emerald" : "neutral"} size="sm">
                            {isPublic ? "Public" : "Invite-Only"}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-[#475467] mt-1 leading-relaxed">
                          When ON, students can find your mess name, landmark, and veg/non-veg tag. Your phone number and UPI ID stay private until you approve them.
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
                          label="Area / Campus Landmark"
                          placeholder="e.g. Near MIT ADT Gate 2, Pune"
                          value={areaLandmark}
                          onChange={(e) => setAreaLandmark(e.target.value)}
                        />
                        <div>
                          <label className="block text-xs font-bold text-[#344054] mb-1">Diet Type</label>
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
                              <span>Pure Veg</span>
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
                              <span>Veg / Non-Veg</span>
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
                      Step 2 of 5
                    </Badge>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                      Meal Slots &amp; Weekday Schedule
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                      Configure serving timings and days open. Supports 1, 2, or 3+ custom meal slots.
                    </p>
                  </div>
                  <Button
                    variant="outline-emerald"
                    size="sm"
                    onClick={handleAddSlot}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Custom Slot
                  </Button>
                </div>

                {/* Quick Schedule Presets */}
                <div className="p-3.5 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC] space-y-2">
                  <span className="text-[11px] font-bold text-[#475467] uppercase tracking-wider block">
                    Quick Preset Configurations
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {SLOT_PRESETS.map((preset) => {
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
                          label="Serving Start Time"
                          value={slot.startTime}
                          onChange={(newTime24) => {
                            const newSlots = [...slots];
                            newSlots[index].startTime = newTime24;
                            setSlots(newSlots);
                          }}
                        />
                        <TimePicker12h
                          label="Serving End Time"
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
                          Open Weekdays
                        </label>
                        <div className="grid grid-cols-7 gap-1 sm:gap-2">
                          {WEEKDAYS.map((w) => {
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
                    Step 3 of 5
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                    Portion Types &amp; Pricing
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                    Define Half ₹60, Full ₹80, or custom meal options for each configured slot.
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
                            <span>{slot.name} Slot Portions</span>
                            <Badge variant="neutral" size="sm">
                              {formatTime12h(slot.startTime)} - {formatTime12h(slot.endTime)}
                            </Badge>
                          </h3>
                        </div>

                        {/* Primary Diets */}
                        <div className="space-y-2.5">
                          <span className="text-[11px] font-bold text-[#475467] uppercase tracking-wider block">
                            Primary Diet Portions
                          </span>
                          {currentPortions.filter((p) => !p.isCustom).map((p, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-3 p-3 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB]"
                            >
                              <div className="flex-1">
                                <Input
                                  placeholder="Portion Name"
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
                                  placeholder="Price (₹)"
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
                                <span className="font-medium">Default</span>
                              </label>
                            </div>
                          ))}
                        </div>

                        {/* Custom Special Thalis */}
                        <div className="space-y-2.5 pt-3 border-t border-[#F2F4F7]">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-bold text-[#0F5132] uppercase tracking-wider block">
                                Custom Meal &amp; Special Thalis (Optional)
                              </span>
                              <p className="text-[11px] text-[#667085]">
                                Hidden by default. Toggle ON per day in the Daily Menu Manager.
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline-emerald"
                              size="sm"
                              onClick={() => {
                                const newCustom: SetupPortion = {
                                  name: "Chicken Thali",
                                  priceRupees: "120",
                                  pricePaise: 12000,
                                  isDefault: false,
                                  isCustom: true,
                                  note: "Special thali with non-veg / paneer",
                                };
                                updatePortionsForSlot(slotKey, [...currentPortions, newCustom]);
                              }}
                              className="text-xs shrink-0 self-start sm:self-auto"
                            >
                              Add Custom Option
                            </Button>
                          </div>

                          {currentPortions.filter((p) => p.isCustom).map((p, cIdx) => (
                            <div
                              key={cIdx}
                              className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 p-3 rounded-lg border border-[#A7F3D0] bg-[#ECFDF3]/40"
                            >
                              <div className="flex-1 w-full">
                                <Input
                                  placeholder="Option Name (e.g. Chicken Thali, Paneer Feast)"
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
                                  placeholder="Price (₹)"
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
                                  placeholder="Short note (e.g. extra curry & sweet)"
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
                    Step 4 of 5
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                    Billing Plan Styles
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                    Enable one or more customer billing options for your mess.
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
                          Pay-Per-Meal (Actual Consumed)
                        </h4>
                        <Badge variant="emerald" size="sm">
                          Most Flexible
                        </Badge>
                      </div>
                      <p className="text-xs text-[#475467] mt-1">
                        Billed per plate eaten or expected. ₹0 charged when student skips before cutoff.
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
                            Monthly Flat Package (Fixed Advance)
                          </h4>
                          <Badge variant="amber" size="sm">
                            Predictable Revenue
                          </Badge>
                        </div>
                        <p className="text-xs text-[#475467] mt-1">
                          Fixed monthly subscription fee paid at beginning of cycle.
                        </p>
                      </div>
                    </div>

                    {enableMonthly && (
                      <div className="pt-2 pl-7 space-y-3 border-t border-[#A7F3D0]/60">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label="Monthly Package Price (₹)"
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
                              Enable Skip Credit Deduction Rule
                            </span>
                          </label>

                          {enableMonthlySkipCredit && (
                            <div className="grid grid-cols-2 gap-3 pt-1">
                              <Input
                                label="Credit per meal skipped (₹)"
                                value={monthlyCreditPerSkipRupees}
                                onChange={(e) => setMonthlyCreditPerSkipRupees(e.target.value)}
                                isMono
                              />
                              <Input
                                label="Max skips credited / month"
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
                    Step 5 of 5
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                    Cutoff Rules &amp; Operations
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
                    Prevent food waste and late skip disputes with automated cutoff enforcement.
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Dynamic Slot Cutoff Rules */}
                  {slots.map((slot, index) => {
                    const defaultCutoff = slot.name.toLowerCase().includes("dinner") ? "17:30" : "10:30";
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
                              {slot.name} Skip Cutoff Rule
                            </span>
                            <p className="text-xs text-[#667085]">
                              Serving: {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                            </p>
                          </div>
                          <Badge variant="neutral" size="sm">
                            {isPrevDay ? "Previous Day Cutoff" : "Same Day Cutoff"}
                          </Badge>
                        </div>

                        {/* Day Selector Pill Buttons */}
                        <div>
                          <label className="text-xs font-bold text-[#344054] block mb-1.5">
                            Cutoff Day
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
                              Same Day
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
                              Previous Day
                            </button>
                          </div>
                        </div>

                        {/* Manual 12-Hour Time Picker */}
                        <TimePicker12h
                          label="Cutoff Deadline Time"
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
                              Students must skip before {formatTime12h(currentCutoff)} IST {isPrevDay ? "on the previous day" : "on the same day"}.
                            </span>
                            <p className="text-[11px] text-[#475467] mt-0.5">
                              After cutoff, student app disables skip toggle and kitchen plate count is locked.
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
                        Walk-in Guest Mode
                      </h4>
                      <p className="text-xs text-[#475467] mt-0.5">
                        Allow one-time walk-ins or guest eaters without monthly membership.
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
                        Allow Student Self-Pause
                      </h4>
                      <p className="text-xs text-[#475467] mt-0.5">
                        Students can declare 3-15 day pauses during semester exams or vacation.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowPause}
                      onChange={(e) => setAllowPause(e.target.checked)}
                      className="w-5 h-5 rounded text-[#0F5132] mt-0.5 cursor-pointer"
                    />
                  </div>

                  {/* UPI ID for Customer Payments */}
                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-white space-y-2">
                    <label className="text-xs font-bold text-[#101828] block">
                      Owner UPI ID (for Auto QR Bill Payments)
                    </label>
                    <Input
                      placeholder="e.g. yourname@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      leftIcon={<IndianRupee className="w-4 h-4 text-[#0F5132]" />}
                      isMono
                      hint="Students scan and pay dues directly to this VPA"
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
                    Configuration Review
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475467]">
                    Review your setup rules. Click &quot;Publish Mess&quot; to make your join code and live headcount active.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <span className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                      Basics
                    </span>
                    <p className="font-bold text-sm text-[#101828]">{messName}</p>
                    <p className="text-[#475467]">{address}</p>
                    <p className="font-numeric font-bold text-[#101828]">
                      Join Code: <span className="text-[#0F5132]">{joinCode}</span>
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <span className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                      Slots &amp; Portions
                    </span>
                    {slots.map((s) => {
                      const portions = getPortionsForSlot(s);
                      const half = portions.find(p => !p.isCustom && p.name.toLowerCase().includes("half"))?.priceRupees || "60";
                      const full = portions.find(p => !p.isCustom && p.name.toLowerCase().includes("full"))?.priceRupees || "80";
                      const customs = portions.filter(p => p.isCustom);
                      return (
                        <div key={s.id || s.name} className="space-y-0.5">
                          <p className="font-semibold text-[#101828]">
                            {s.name}: Half ₹{half} / Full ₹{full} ({formatTime12h(s.startTime)} – {formatTime12h(s.endTime)})
                          </p>
                          {customs.length > 0 && (
                            <p className="text-[11px] text-[#0F5132] font-medium">
                              Custom Specials: {customs.map(c => `${c.name} (₹${c.priceRupees})`).join(", ")}
                            </p>
                          )}
                        </div>
                      );
                    })}
                    <p className="text-[#667085] pt-0.5">Open 7 Days a week</p>
                  </div>

                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <span className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                      Active Plans
                    </span>
                    {enablePayPerMeal && <p className="font-medium">• Pay-Per-Meal (Per plate consumed)</p>}
                    {enableMonthly && (
                      <p className="font-medium font-numeric">
                        • Monthly Flat ₹{monthlyPriceRupees} (Skip credit: ₹{monthlyCreditPerSkipRupees})
                      </p>
                    )}
                  </div>

                  <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] space-y-1.5">
                    <span className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                      Cutoff &amp; UPI
                    </span>
                    {slots.map((s) => (
                      <p key={s.id || s.name} className="font-numeric">
                        {s.name} Cutoff: {formatTime12h(s.cutoffTime || (s.name.toLowerCase().includes("dinner") ? "17:30" : "10:30"))} IST ({s.cutoffType === "previous_day_time" ? "Previous Day" : "Same Day"})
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
                    Edit Rules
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
                      Publish Mess &amp; Activate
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
                  Previous Step
                </Button>

                <Button
                  variant="primary"
                  size="md"
                  onClick={handleNextStep}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {currentStep === 5 ? "Review & Finish" : "Save & Continue"}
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
              Back
            </Button>

            <Button
              variant="primary"
              size="md"
              className="flex-1"
              onClick={handleNextStep}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {currentStep === 5 ? "Review & Finish" : "Save & Continue"}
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
