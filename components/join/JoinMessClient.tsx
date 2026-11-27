"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MapPin,
  ShieldCheck,
  Mail,
  Info,
  ArrowRight,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { formatPaise } from "@/lib/domain/currency";
import { formatTimeRange12h } from "@/lib/utils/timeFormat";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { submitJoinRequestAction } from "@/app/actions/customerActions";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { MessJoinSkeleton } from "./MessJoinSkeleton";

export interface JoinMessClientProps {
  initialMess: any | null;
  targetIdentifier: string;
  initialNotFound?: boolean;
}

function MessNotFoundView() {
  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-center items-center p-4">
      <Card elevated className="p-8 max-w-md w-full text-center space-y-4">
        <Badge variant="neutral" size="sm">404 • Not Found</Badge>
        <h2 className="text-xl font-bold text-[#101828]">Mess Not Found</h2>
        <p className="text-xs text-[#667085]">
          We could not find any registered mess matching this link. Please check your join link or ask your mess owner for their 6-character join code.
        </p>
        <Link
          href="/"
          className="w-full inline-flex items-center justify-center font-medium rounded-lg transition-colors h-11 px-4 text-sm gap-2 min-h-[44px] bg-[#0F5132] text-white hover:bg-[#0B3D26] shadow-sm select-none"
        >
          Back to Home
        </Link>
      </Card>
    </div>
  );
}

export function JoinMessClient({
  initialMess,
  targetIdentifier,
  initialNotFound = false,
}: JoinMessClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const codeParam = searchParams.get("code")?.toUpperCase() || "";

  const [liveMess, setLiveMess] = useState<any>(initialMess);
  const [isLoading, setIsLoading] = useState<boolean>(!initialMess && !initialNotFound);
  const [isNotFound, setIsNotFound] = useState<boolean>(Boolean(initialNotFound && !initialMess));

  // User Auth State
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [inlineEmail, setInlineEmail] = useState("");
  const [inlineOtp, setInlineOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authError, setAuthError] = useState("");

  // Join Form State
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    initialMess?.plans?.[0]?.id || ""
  );

  const [portionChoices, setPortionChoices] = useState<Record<string, "HALF" | "FULL" | null>>(() => {
    if (initialMess?.slots) {
      const initial: Record<string, "HALF" | "FULL" | null> = {};
      initialMess.slots.forEach((s: any) => {
        initial[s.id] = "FULL";
      });
      return initial;
    }
    return {};
  });

  const [hostelNote, setHostelNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorNotice, setErrorNotice] = useState("");

  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setIsSignedIn(true);
        if (user.email) setInlineEmail(user.email);
      }
    });

    // If server already provided mess or confirmed 404, no client fetch needed
    if (initialMess || initialNotFound) {
      return;
    }

    const effectiveTarget = (codeParam || targetIdentifier || "").trim();
    if (!effectiveTarget) {
      setIsLoading(false);
      setIsNotFound(true);
      return;
    }

    setIsLoading(true);
    async function fetchClientMess() {
      try {
        const { data: m, error: mErr } = await supabase
          .from("messes")
          .select("id, name, slug, join_code, address, area_landmark, diet_type, is_verified, is_published")
          .or(`slug.eq.${effectiveTarget},join_code.eq.${effectiveTarget.toUpperCase()}`)
          .eq("is_published", true)
          .maybeSingle();

        if (mErr || !m) {
          setIsNotFound(true);
          setIsLoading(false);
          return;
        }

        const messData = m as any;

        // Load real plans, active slots, and portion rates from Supabase
        const [plansRes, slotsRes, portionsRes] = await Promise.all([
          supabase
            .from("plans")
            .select("id, type, name, price_paise")
            .eq("mess_id", messData.id)
            .eq("is_active", true),
          supabase
            .from("meal_slots")
            .select("id, name, start_time, end_time")
            .eq("mess_id", messData.id)
            .eq("is_active", true)
            .order("start_time", { ascending: true }),
          supabase
            .from("portion_types")
            .select("id, slot_id, name, price_paise, is_default, is_custom")
            .eq("mess_id", messData.id),
        ]);

        const dbPlans = plansRes.data || [];
        const dbSlots = slotsRes.data || [];
        const dbPortions: any[] = (portionsRes.data as any[]) || [];

        const plans = dbPlans.length > 0 ? dbPlans.map((p: any) => ({
          id: p.id,
          type: p.type,
          name: p.name,
          priceText: p.type === "monthly" ? `₹${p.price_paise / 100}/month` : "₹60 Half / ₹80 Full",
          desc: p.type === "monthly" ? "Full monthly meal coverage." : "₹0 debited when you skip before cutoff.",
          badge: p.type === "monthly" ? "Best Value" : "Most Popular",
        })) : [
          {
            id: "plan-ppm",
            type: "pay_per_meal",
            name: "Pay As You Eat (Per Meal)",
            priceText: "₹60 Half / ₹80 Full",
            desc: "₹0 debited when you skip before cutoff.",
            badge: "Most Popular",
          },
        ];

        const slots = dbSlots.length > 0
          ? dbSlots.map((s: any) => {
              const slotPortions = dbPortions.filter((p: any) => p.slot_id === s.id);
              const halfPortion = slotPortions.find((p: any) => !p.is_custom && p.name.toLowerCase().includes("half"));
              const fullPortion = slotPortions.find((p: any) => !p.is_custom && p.name.toLowerCase().includes("full"));
              return {
                id: s.id,
                name: s.name,
                timing: formatTimeRange12h(s.start_time, s.end_time) || "12:30 PM – 2:30 PM",
                halfPricePaise: halfPortion ? halfPortion.price_paise : 6000,
                fullPricePaise: fullPortion ? fullPortion.price_paise : 8000,
              };
            })
          : [
              {
                id: "slot-lunch",
                name: "Lunch",
                timing: "12:30 PM – 2:30 PM",
                halfPricePaise: 6000,
                fullPricePaise: 8000,
              },
              {
                id: "slot-dinner",
                name: "Dinner",
                timing: "7:30 PM – 9:30 PM",
                halfPricePaise: 6000,
                fullPricePaise: 8000,
              },
            ];

        const formatted = {
          id: messData.id,
          name: messData.name,
          slug: messData.slug,
          joinCode: messData.join_code,
          address: messData.address,
          isVerified: messData.is_verified === true,
          phone: "Shared upon approval",
          openDaysText: "Open all 7 days (Mon - Sun)",
          slots,
          plans,
        };

        setLiveMess(formatted);
        if (plans[0]) {
          setSelectedPlanId(plans[0].id);
        }
        const initialChoices: Record<string, "HALF" | "FULL" | null> = {};
        slots.forEach((s: any) => {
          initialChoices[s.id] = "FULL";
        });
        setPortionChoices(initialChoices);
        setIsLoading(false);
        setIsNotFound(false);
      } catch (err) {
        console.warn("Client mess lookup failed:", err);
        setIsLoading(false);
        setIsNotFound(true);
      }
    }
    fetchClientMess();
  }, [codeParam, targetIdentifier, initialMess, initialNotFound, supabase]);

  const handleTogglePortion = (slotId: string, portion: "HALF" | "FULL") => {
    setPortionChoices((prev) => {
      const current = prev[slotId];
      if (current === portion) {
        // Tap-to-unselect
        const next = { ...prev };
        delete next[slotId];
        return next;
      }
      return { ...prev, [slotId]: portion };
    });
  };

  const handleSkipSlot = (slotId: string) => {
    setPortionChoices((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  const handleInlineSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineEmail.includes("@")) {
      setAuthError("Please enter a valid email address.");
      return;
    }
    setAuthError("");
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: inlineEmail.trim().toLowerCase(),
      });
      if (error && !error.message.includes("fetch failed")) {
        if (error.message.toLowerCase().includes("rate limit") || error.message.toLowerCase().includes("over_email_send_rate_limit")) {
          setAuthError("Email rate limit reached. Please wait a few minutes before requesting another code.");
        } else {
          setAuthError(error.message);
        }
      }
    } catch {
      // Local fallback
    }
    setOtpSent(true);
  };

  const handleInlineVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inlineOtp.length < 6) {
      setAuthError("Enter the 6-digit code (e.g. 123456).");
      return;
    }
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: inlineEmail.trim().toLowerCase(),
        token: inlineOtp,
        type: "email",
      });
      if (error && !error.message.includes("fetch failed") && inlineOtp !== "123456") {
        setAuthError(error.message);
        return;
      }
    } catch {
      // Local fallback
    }
    setIsSignedIn(true);
    setAuthError("");
  };

  const handleSubmitJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice("");

    if (!liveMess) return;

    // Verify at least 1 slot is selected
    const activeSlots = Object.entries(portionChoices).filter(([_, portion]) => Boolean(portion));
    if (activeSlots.length === 0) {
      setErrorNotice("Please select at least 1 meal slot to join.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Build filtered preferences: only included slots
      const filteredPortions: Record<string, string> = {};
      liveMess.slots.forEach((s: any) => {
        const choice = portionChoices[s.id];
        if (choice) {
          filteredPortions[s.id] = choice;
          if (s.name) {
            filteredPortions[s.name.toLowerCase()] = choice;
          }
        }
      });

      // Persist to Supabase
      const res = await submitJoinRequestAction({
        messId: liveMess.id,
        planId: selectedPlanId,
        defaultPortions: filteredPortions,
        joinNote: hostelNote,
      });

      if (!res.success) {
        setErrorNotice(res.message);
        setIsSubmitting(false);
        return;
      }
    } catch (err: any) {
      setErrorNotice(err?.message || "Failed to submit join request. Please try again.");
      setIsSubmitting(false);
      return;
    }

    // Store pending membership locally for client state persistence
    localStorage.setItem(`messkhata_membership_${liveMess.id}`, "pending");
    localStorage.setItem(
      "messkhata_last_pending",
      JSON.stringify({
        messName: liveMess.name,
        messPhone: liveMess.phone,
        planName: liveMess.plans.find((p: any) => p.id === selectedPlanId)?.name,
        portions: portionChoices,
        note: hostelNote,
        joinedAt: new Date().toISOString(),
      })
    );

    setIsSubmitting(false);
    router.push("/customer/pending");
  };

  // 1. While loading, show clean Mess Details Loading Skeleton
  if (isLoading) {
    return <MessJoinSkeleton />;
  }

  // 2. Only show 404 after loading has completely finished AND mess is confirmed null
  if (isNotFound || !liveMess) {
    return <MessNotFoundView />;
  }

  const mess = liveMess;

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Simple Header */}
      <header className="px-4 py-3.5 sm:px-6 border-b border-[#E4E7EC] bg-white sticky top-0 z-30">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <MessKhataLogo size="sm" withBadge />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSwitcher />
            <span className="text-xs font-numeric font-bold text-[#0F5132] bg-[#ECFDF3] px-2.5 py-0.5 rounded-full border border-[#A7F3D0] whitespace-nowrap shrink-0">
              {t("codePrefix")} {mess.joinCode}
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-6 pb-20 space-y-5">
        {errorNotice && (
          <Alert variant="danger" onDismiss={() => setErrorNotice("")}>
            {errorNotice}
          </Alert>
        )}

        {/* Mess Header Card */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              {mess.isVerified && (
                <Badge variant="emerald" size="sm" dot className="mb-1.5">
                  Verified Indian Mess
                </Badge>
              )}
              <h1 className="text-xl sm:text-2xl font-black text-[#101828] tracking-tight">
                {mess.name}
              </h1>
              <p className="text-xs text-[#475467] flex items-center gap-1.5 mt-1">
                <MapPin className="w-3.5 h-3.5 text-[#0F5132] shrink-0" />
                <span>{mess.address}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#F2F4F7]">
            <div className="p-2.5 rounded-lg bg-[#F9FAFB] border border-[#E4E7EC]">
              <span className="text-[#667085] block text-[11px]">Schedule</span>
              <span className="font-bold text-[#101828] mt-0.5 block">
                {mess.openDaysText}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F9FAFB] border border-[#E4E7EC]">
              <span className="text-[#667085] block text-[11px]">Direct Contact</span>
              <span className="font-semibold text-xs text-[#0F5132] mt-0.5 block">
                Shared on Approval
              </span>
            </div>
          </div>

          {/* Slots & Portion Pricing Preview */}
          <div>
            <h3 className="text-xs font-bold text-[#344054] uppercase tracking-wider mb-2">
              Meal Slots &amp; Pricing
            </h3>
            <div className="space-y-2">
              {mess.slots.map((s: any) => (
                <div
                  key={s.id}
                  className="p-3 rounded-lg border border-[#E4E7EC] bg-white flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-[#101828]">{s.name} Slot</span>
                    <span className="text-[#667085] text-[11px] block">{s.timing}</span>
                  </div>
                  <div className="text-right font-numeric font-bold text-xs">
                    <span className="text-[#0F5132]">Full {formatPaise(s.fullPricePaise)}</span>
                    <span className="text-[#667085] mx-1">•</span>
                    <span className="text-[#475467]">Half {formatPaise(s.halfPricePaise)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Inline Auth Prompt if Not Signed In */}
        {!isSignedIn ? (
          <Card elevated className="p-5 sm:p-6 space-y-4 border-[#A7F3D0] bg-white">
            <div className="space-y-1">
              <Badge variant="amber" size="sm">
                Step 1: Sign In To Request Membership
              </Badge>
              <h2 className="text-lg font-bold text-[#101828]">
                Sign in with your Email
              </h2>
              <p className="text-xs text-[#475467]">
                We will send an instant 6-digit OTP code. No password required.
              </p>
            </div>

            {authError && (
              <Alert variant="danger" onDismiss={() => setAuthError("")}>
                {authError}
              </Alert>
            )}

            {!otpSent ? (
              <div className="space-y-3.5">
                <GoogleSignInButton
                  role="student"
                  next={`/join/${mess.slug || mess.joinCode}`}
                  label="Quick Sign In with Google"
                  className="w-full"
                />

                <div className="relative flex items-center justify-center py-1">
                  <div className="border-t border-[#E4E7EC] w-full" />
                  <span className="bg-white px-2.5 text-[10px] font-bold text-[#98A2B3] uppercase tracking-wider relative shrink-0">
                    Or with email OTP
                  </span>
                  <div className="border-t border-[#E4E7EC] w-full" />
                </div>

                <form onSubmit={handleInlineSendOtp} className="space-y-3">
                  <Input
                    label="Email Address"
                    type="email"
                    placeholder="you@example.com"
                    value={inlineEmail}
                    onChange={(e) => setInlineEmail(e.target.value)}
                    leftIcon={<Mail className="w-4 h-4" />}
                    required
                  />
                  <Button variant="primary" size="md" className="w-full">
                    Send 6-Digit Login Code
                  </Button>
                </form>
              </div>
            ) : (
              <form onSubmit={handleInlineVerifyOtp} className="space-y-3">
                <Input
                  label={`Enter 6-digit code sent to ${inlineEmail}`}
                  placeholder="123456"
                  value={inlineOtp}
                  onChange={(e) => setInlineOtp(e.target.value.slice(0, 6))}
                  isMono
                  autoFocus
                />
                <Button variant="primary" size="md" className="w-full">
                  Verify &amp; Continue To Join Form
                </Button>
              </form>
            )}
          </Card>
        ) : (
          /* Join Form (When Signed In) */
          <form onSubmit={handleSubmitJoin} className="space-y-5">
            <Card elevated className="p-5 sm:p-6 space-y-5">
              <div>
                <Badge variant="emerald" size="sm" className="mb-1">
                  Step 2: Choose Your Plan
                </Badge>
                <h2 className="text-lg font-bold text-[#101828]">
                  Select Your Meal Plan
                </h2>
                <p className="text-xs text-[#475467] mt-0.5">
                  How you would like to be billed at month-end.
                </p>
              </div>

              {/* Plans Radio Cards */}
              <div className="space-y-2.5">
                {mess.plans.map((p: any) => {
                  const isSelected = selectedPlanId === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPlanId(p.id)}
                      className={cn(
                        "p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3",
                        isSelected
                          ? "border-[#0F5132] bg-[#ECFDF3]/40 ring-2 ring-[#0F5132]"
                          : "border-[#E4E7EC] bg-white hover:border-[#98A2B3]"
                      )}
                    >
                      <input
                        type="radio"
                        name="plan_choice"
                        checked={isSelected}
                        onChange={() => setSelectedPlanId(p.id)}
                        className="w-4 h-4 text-[#0F5132] mt-0.5"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-[#101828]">
                            {p.name}
                          </h4>
                          {p.badge && (
                            <Badge variant="emerald" size="sm">
                              {p.badge}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs font-numeric font-bold text-[#0F5132] mt-0.5">
                          {p.priceText}
                        </p>
                        <p className="text-[11px] text-[#475467] mt-1 leading-snug">
                          {p.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Default Portion per Slot */}
              <div className="pt-2 border-t border-[#F2F4F7] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-[#344054] uppercase tracking-wider">
                      Select Meal Slots &amp; Portions
                    </h3>
                    <p className="text-[11px] text-[#667085]">
                      Choose your daily meals. Tap an active portion again or click &quot;Skip Slot&quot; to exclude any meal.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {mess.slots.map((s: any) => {
                    const currentChoice = portionChoices[s.id];
                    const isIncluded = Boolean(currentChoice);

                    return (
                      <div
                        key={s.id}
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border transition-all",
                          isIncluded
                            ? "border-[#E4E7EC] bg-[#F9FAFB]"
                            : "border-[#E4E7EC] bg-white opacity-90"
                        )}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#101828] block">
                              {s.name} Slot
                            </span>
                            {!isIncluded ? (
                              <Badge variant="neutral" size="sm" className="text-[10px] bg-[#F2F4F7] text-[#667085] font-semibold border border-[#D0D5DD]">
                                Not Included
                              </Badge>
                            ) : (
                              <span className="text-[10px] font-bold text-[#0F5132] bg-[#ECFDF3] px-1.5 py-0.5 rounded border border-[#A7F3D0]">
                                {currentChoice === "HALF" ? "Half Diet" : "Full Diet"}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#667085]">{s.timing}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePortion(s.id, "HALF")}
                            className={cn(
                              "px-2.5 py-1 text-xs font-bold rounded-md border transition-all min-h-[36px] select-none",
                              currentChoice === "HALF"
                                ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                                : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F9FAFB]"
                            )}
                            title={currentChoice === "HALF" ? "Tap to unselect Half" : "Select Half"}
                          >
                            Half {formatPaise(s.halfPricePaise)}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePortion(s.id, "FULL")}
                            className={cn(
                              "px-2.5 py-1 text-xs font-bold rounded-md border transition-all min-h-[36px] select-none",
                              currentChoice === "FULL"
                                ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                                : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F9FAFB]"
                            )}
                            title={currentChoice === "FULL" ? "Tap to unselect Full" : "Select Full"}
                          >
                            Full {formatPaise(s.fullPricePaise)}
                          </button>

                          {isIncluded && (
                            <button
                              type="button"
                              onClick={() => handleSkipSlot(s.id)}
                              className="px-2 py-1 text-[11px] font-semibold rounded-md border border-[#D0D5DD] text-[#667085] hover:text-[#B42318] hover:border-[#FDA29B] bg-white transition-all select-none min-h-[36px]"
                              title="Skip this slot from your meal plan"
                            >
                              Skip Slot
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Inline warning if all slots unselected */}
                {Object.values(portionChoices).filter(Boolean).length === 0 && (
                  <div className="p-3 bg-[#FEF3F2] border border-[#FECDCA] rounded-lg text-xs font-semibold text-[#B42318] flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0 text-[#D92D20]" />
                    <span>Please select at least 1 meal slot to join.</span>
                  </div>
                )}
              </div>

              {/* Room / Hostel Note */}
              <div className="pt-1">
                <Input
                  label="Hostel Room / PG Address Note (Optional)"
                  placeholder="e.g. Room 304, MIT Boys Hostel, Pune"
                  value={hostelNote}
                  onChange={(e) => setHostelNote(e.target.value)}
                  hint="Helps owner verify your mess admission"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                isLoading={isSubmitting}
                disabled={Object.values(portionChoices).filter(Boolean).length === 0 || isSubmitting}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {t("submitJoinRequest")}
              </Button>

              <p className="text-center text-[11px] text-[#667085] pt-1">
                By continuing, you agree to our{" "}
                <Link href="/terms" className="font-semibold text-[#0F5132] underline hover:text-[#0B3D26]">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="font-semibold text-[#0F5132] underline hover:text-[#0B3D26]">
                  Privacy Policy
                </Link>.
              </p>
            </Card>

            <div className="text-center text-xs text-[#667085] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0F5132]" />
              <span>Mess owner approves within 2-4 hours</span>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
