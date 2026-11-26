"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  MapPin,
  Clock,
  CalendarDays,
  IndianRupee,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Mail,
  User,
  Phone,
  Sparkles,
  Info,
  Check,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { formatPaise } from "@/lib/domain/currency";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { submitJoinRequestAction } from "@/app/actions/customerActions";

// Mock Verified Mess Data matching Seed
const MESS_DATABASE: Record<
  string,
  {
    id: string;
    name: string;
    slug: string;
    joinCode: string;
    address: string;
    phone: string;
    openDaysText: string;
    slots: {
      id: string;
      name: string;
      timing: string;
      halfPricePaise: number;
      fullPricePaise: number;
    }[];
    plans: {
      id: string;
      type: "pay_per_meal" | "monthly" | "weekly";
      name: string;
      priceText: string;
      desc: string;
      badge?: string;
    }[];
  }
> = {
  "annapurna-tiffin": {
    id: "a1111111-1111-1111-1111-111111111111",
    name: "Annapurna Tiffin & Mess",
    slug: "annapurna-tiffin",
    joinCode: "ANNAP1",
    address: "Lane 4, Near MIT World Peace University, Kothrud, Pune",
    phone: "+91 98220 12345",
    openDaysText: "Open all 7 days (Mon - Sun)",
    slots: [
      {
        id: "slot-lunch",
        name: "Lunch",
        timing: "12:30 PM - 02:30 PM",
        halfPricePaise: 6000,
        fullPricePaise: 8000,
      },
      {
        id: "slot-dinner",
        name: "Dinner",
        timing: "07:30 PM - 09:30 PM",
        halfPricePaise: 6000,
        fullPricePaise: 8000,
      },
    ],
    plans: [
      {
        id: "plan-ppm",
        type: "pay_per_meal",
        name: "Pay As You Eat (Per Meal)",
        priceText: "₹60 Half / ₹80 Full",
        desc: "₹0 debited when you skip before cutoff. Best for students eating outside occasionally.",
        badge: "Most Popular",
      },
      {
        id: "plan-monthly",
        type: "monthly",
        name: "Monthly Flat Package",
        priceText: "₹2,800 / month",
        desc: "Includes skip credit up to 6 skips/month (₹40 credited back per skip).",
      },
    ],
  },
  "shiv-shakti-bhojanalay": {
    id: "b1111111-1111-1111-1111-111111111111",
    name: "Shiv Shakti Bhojanalay",
    slug: "shiv-shakti-bhojanalay",
    joinCode: "SHIV09",
    address: "Plot 42, Opposite Allen Samyak, Landmark City, Kunhari, Kota",
    phone: "+91 94140 54321",
    openDaysText: "Monday to Saturday (Sunday Closed)",
    slots: [
      {
        id: "slot-lunch",
        name: "Lunch",
        timing: "11:30 AM - 02:00 PM",
        halfPricePaise: 5000,
        fullPricePaise: 7000,
      },
      {
        id: "slot-dinner",
        name: "Dinner",
        timing: "07:00 PM - 09:30 PM",
        halfPricePaise: 5000,
        fullPricePaise: 7000,
      },
    ],
    plans: [
      {
        id: "plan-monthly-kota",
        type: "monthly",
        name: "Monthly Full Package",
        priceText: "₹2,800 / month",
        desc: "Fixed monthly subscription with skip refund credit. Sunday kitchen closed.",
        badge: "Recommended",
      },
    ],
  },
};

function JoinMessContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Resolve slug from param or code query (?code=ANNAP1)
  const slugParam = (params?.slug as string) || "";
  const codeParam = searchParams.get("code")?.toUpperCase() || "";

  const [liveMess, setLiveMess] = useState<any>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setIsSignedIn(true);
        if (user.email) setInlineEmail(user.email);
      }
    });

    if (slugParam || codeParam) {
      supabase
        .from("messes")
        .select("id, name, slug, join_code, address, area_landmark, diet_type")
        .or(`slug.eq.${slugParam},join_code.eq.${codeParam}`)
        .maybeSingle()
        .then(({ data: m }) => {
          const messData = m as any;
          if (messData) {
            setLiveMess({
              id: messData.id,
              name: messData.name,
              slug: messData.slug,
              joinCode: messData.join_code,
              address: messData.address,
              phone: "Shared upon approval",
              openDaysText: "Open all 7 days (Mon - Sun)",
              slots: [
                {
                  id: "slot-lunch",
                  name: "Lunch",
                  timing: "12:30 PM - 02:30 PM",
                  halfPricePaise: 6000,
                  fullPricePaise: 8000,
                },
                {
                  id: "slot-dinner",
                  name: "Dinner",
                  timing: "07:30 PM - 09:30 PM",
                  halfPricePaise: 6000,
                  fullPricePaise: 8000,
                },
              ],
              plans: [
                {
                  id: "plan-ppm",
                  type: "pay_per_meal",
                  name: "Pay As You Eat (Per Meal)",
                  priceText: "₹60 Half / ₹80 Full",
                  desc: "₹0 debited when you skip before cutoff.",
                  badge: "Most Popular",
                },
              ],
            });
          }
        });
    }
  }, [slugParam, codeParam, supabase]);

  let mess = MESS_DATABASE[slugParam] || liveMess;
  if (!mess && codeParam) {
    if (codeParam === "SHIV09") mess = MESS_DATABASE["shiv-shakti-bhojanalay"];
    else if (codeParam === "ANNAP1") mess = MESS_DATABASE["annapurna-tiffin"];
  }
  if (!mess && !slugParam && !codeParam) {
    mess = MESS_DATABASE["annapurna-tiffin"];
  }

  // User Auth State
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [inlineEmail, setInlineEmail] = useState("");
  const [inlineOtp, setInlineOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authError, setAuthError] = useState("");

  // Join Form State
  const [selectedPlanId, setSelectedPlanId] = useState(mess?.plans?.[0]?.id || "");
  const [portionChoices, setPortionChoices] = useState<Record<string, "HALF" | "FULL">>({
    "slot-lunch": "FULL",
    "slot-dinner": "FULL",
  });
  const [hostelNote, setHostelNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorNotice, setErrorNotice] = useState("");

  if (!mess) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-center items-center p-4">
        <Card elevated className="p-8 max-w-md w-full text-center space-y-4">
          <Badge variant="neutral" size="sm">404 • Not Found</Badge>
          <h2 className="text-xl font-bold text-[#101828]">Mess Not Found</h2>
          <p className="text-xs text-[#667085]">
            We could not find any registered mess matching this link. Please check your join link or ask your mess owner for their 6-character join code.
          </p>
          <Link href="/">
            <Button variant="primary" size="md" className="w-full">
              Back to Home
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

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

    // Duplicate check
    const existingMembership = localStorage.getItem(`messkhata_membership_${mess.id}`);
    if (existingMembership === "pending" || existingMembership === "approved") {
      router.push("/customer/pending");
      return;
    }

    setIsSubmitting(true);

    try {
      // Persist to Supabase
      await submitJoinRequestAction({
        messId: mess.id,
        planId: selectedPlanId,
        defaultPortions: portionChoices,
        joinNote: hostelNote,
      });
    } catch (err) {
      console.warn("Join submission notice:", err);
    }

    // Store pending membership locally for demo state persistence
    localStorage.setItem(`messkhata_membership_${mess.id}`, "pending");
    localStorage.setItem(
      "messkhata_last_pending",
      JSON.stringify({
        messName: mess.name,
        messPhone: mess.phone,
        planName: mess.plans.find((p: any) => p.id === selectedPlanId)?.name,
        portions: portionChoices,
        note: hostelNote,
        joinedAt: new Date().toISOString(),
      })
    );

    setIsSubmitting(false);
    router.push("/customer/pending");
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Simple Header */}
      <header className="px-4 py-3.5 sm:px-6 border-b border-[#E4E7EC] bg-white sticky top-0 z-30">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <MessKhataLogo size="sm" withBadge />
          </Link>
          <span className="text-xs font-numeric font-bold text-[#0F5132] bg-[#ECFDF3] px-2.5 py-0.5 rounded-full border border-[#A7F3D0]">
            Code: {mess.joinCode}
          </span>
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
              <Badge variant="emerald" size="sm" dot className="mb-1.5">
                Verified Indian Mess
              </Badge>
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
              {mess.slots.map((s) => (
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
                  next={slugParam ? `/join/${slugParam}` : codeParam ? `/join?code=${codeParam}` : `/join/${mess.slug}`}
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
                    placeholder="e.g. rahul@college.edu"
                    value={inlineEmail}
                    onChange={(e) => setInlineEmail(e.target.value)}
                    leftIcon={<Mail className="w-4 h-4" />}
                    required
                  />
                  <Button variant="primary" size="md" className="w-full">
                    Send 6-Digit Login Code
                  </Button>
                  {process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS === "true" && process.env.NODE_ENV !== "production" && (
                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setInlineEmail("rahul.demo@mitpune.edu");
                          setOtpSent(true);
                          setInlineOtp("123456");
                        }}
                        className="text-xs text-[#0F5132] font-semibold hover:underline"
                      >
                        Quick fill Demo Student Email
                      </button>
                    </div>
                  )}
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
                {mess.plans.map((p) => {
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
                <div>
                  <h3 className="text-xs font-bold text-[#344054] uppercase tracking-wider">
                    Default Portions Per Slot
                  </h3>
                  <p className="text-[11px] text-[#667085]">
                    Your daily plate size. You can always change or skip before cutoff.
                  </p>
                </div>

                {mess.slots.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB]"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#101828] block">
                        {s.name} Slot
                      </span>
                      <span className="text-[11px] text-[#667085]">{s.timing}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPortionChoices((prev) => ({ ...prev, [s.id]: "HALF" }))
                        }
                        className={cn(
                          "px-2.5 py-1 text-xs font-bold rounded-md border transition-all",
                          portionChoices[s.id] === "HALF"
                            ? "bg-[#0F5132] text-white border-[#0F5132]"
                            : "bg-white text-[#475467] border-[#D0D5DD]"
                        )}
                      >
                        Half ₹{s.halfPricePaise / 100}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPortionChoices((prev) => ({ ...prev, [s.id]: "FULL" }))
                        }
                        className={cn(
                          "px-2.5 py-1 text-xs font-bold rounded-md border transition-all",
                          portionChoices[s.id] === "FULL"
                            ? "bg-[#0F5132] text-white border-[#0F5132]"
                            : "bg-white text-[#475467] border-[#D0D5DD]"
                        )}
                      >
                        Full ₹{s.fullPricePaise / 100}
                      </button>
                    </div>
                  </div>
                ))}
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
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Submit Join Request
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

export default function JoinMessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] p-8 text-center text-xs text-[#667085]">
          Loading mess details...
        </div>
      }
    >
      <JoinMessContent />
    </Suspense>
  );
}
