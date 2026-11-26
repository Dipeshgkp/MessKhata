"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import {
  ChefHat,
  UtensilsCrossed,
  CheckCircle2,
  ArrowRight,
  User,
  Phone,
  Building2,
  ShieldCheck,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";

// Strict Zod schema for profile onboarding
const profileSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(60, "Full name cannot exceed 60 characters"),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number"),
  activeRole: z.enum(["owner", "customer"], {
    message: "Please choose your account role",
  }),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ProfileOnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
          <div className="w-7 h-7 border-2 border-[#0F5132] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ProfileOnboardingContent />
    </Suspense>
  );
}

function ProfileOnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const roleParam = searchParams.get("role");
  const isRoleExplicit = roleParam === "student" || roleParam === "owner" || roleParam === "customer";
  const initialRole: "owner" | "customer" = roleParam === "owner" ? "owner" : "customer";

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [activeRole, setActiveRole] = useState<"owner" | "customer">(initialRole);
  const [isChangingRole, setIsChangingRole] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const supabase = createClient();

  React.useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (user) {
        const { data: profile } = await (supabase.from("profiles") as any)
          .select("full_name, phone, active_role")
          .eq("id", user.id)
          .maybeSingle();

        if (profile?.full_name && profile?.phone) {
          if (profile.active_role === "owner") {
            router.push("/owner/kitchen");
          } else {
            router.push("/customer/today");
          }
        } else if (profile) {
          if (profile.full_name) setFullName(profile.full_name);
          if (profile.phone) setPhone(profile.phone.replace("+91", ""));
          if (roleParam === "owner") {
            setActiveRole("owner");
          } else if (profile.active_role) {
            setActiveRole(profile.active_role as any);
          } else if (roleParam) {
            setActiveRole(roleParam === "owner" ? "owner" : "customer");
          }
        }
      }
    });
  }, [router, supabase, roleParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSubmitError("");

    // Validate with Zod
    const result = profileSchema.safeParse({
      fullName: fullName.trim(),
      phone: phone.replace(/\D/g, "").slice(-10),
      activeRole,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((err: z.ZodIssue) => {
        if (err.path[0]) {
          fieldErrors[err.path[0].toString()] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      // Get current user session if authenticated
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { error } = await (supabase.from("profiles") as any)
          .update({
            full_name: result.data.fullName,
            phone: `+91${result.data.phone}`,
            active_role: result.data.activeRole,
          })
          .eq("id", user.id);

        if (error && !error.message.includes("fetch failed")) {
          setSubmitError(error.message);
          setIsSubmitting(false);
          return;
        }
      }

      // Navigate based on role selection
      if (result.data.activeRole === "owner") {
        router.push("/owner/setup");
      } else {
        router.push("/customer/today");
      }
    } catch {
      // Local fallback
      if (activeRole === "owner") {
        router.push("/owner/setup");
      } else {
        router.push("/customer/today");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-between antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Header */}
      <header className="px-4 py-4 sm:px-8 border-b border-[#E4E7EC] bg-white flex items-center justify-between">
        <Link href="/" className="hover:opacity-95 transition-opacity">
          <MessKhataLogo size="md" withBadge />
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <span className="text-xs font-numeric font-semibold text-[#0F5132] bg-[#ECFDF3] px-2.5 py-1 rounded-full border border-[#A7F3D0]">
            Step 1 of 2
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-4">
        <div className="w-full max-w-lg space-y-4">
          <Card elevated className="p-6 sm:p-8">
            <div className="space-y-1 mb-6 text-left">
              <Badge variant="emerald" size="sm" dot className="mb-1">
                {t("completeProfile")}
              </Badge>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#101828] tracking-tight">
                {t("onboardingTitle")}
              </h1>
              <p className="text-xs sm:text-sm text-[#475467] leading-relaxed">
                {t("onboardingSubtitle")}
              </p>
            </div>

            {submitError && (
              <Alert variant="danger" className="mb-4">
                {submitError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Full Name */}
              <Input
                label={t("fullNameLabel")}
                placeholder="e.g. Aarav Sharma or Rajesh Patel"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                leftIcon={<User className="w-4 h-4" />}
                error={errors.fullName}
                required
              />

              {/* Phone with +91 Indian Prefix */}
              <div>
                <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                  {t("phoneLabel")}
                </label>
                <div className="flex rounded-lg border border-[#D0D5DD] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05)] overflow-hidden focus-within:border-[#0F5132] focus-within:ring-2 focus-within:ring-[#ECFDF3]">
                  <div className="bg-[#F2F4F7] px-3 flex items-center text-xs font-bold text-[#475467] border-r border-[#D0D5DD] select-none font-numeric">
                    +91
                  </div>
                  <input
                    type="tel"
                    placeholder="98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="w-full h-11 px-3.5 text-sm text-[#101828] placeholder-[#98A2B3] focus:outline-none font-numeric"
                    required
                  />
                </div>
                {errors.phone && (
                  <p className="text-xs text-[#B42318] font-medium mt-1">
                    {errors.phone}
                  </p>
                )}
              </div>

              {/* Role Selection or Compact Confirmation Pill */}
              {isRoleExplicit && !isChangingRole ? (
                <div>
                  <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                    Account Role
                  </label>
                  <div
                    className={cn(
                      "p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors",
                      activeRole === "owner"
                        ? "bg-[#FEF6EE] border-[#FECDCA]"
                        : "bg-[#ECFDF3] border-[#A7F3D0]"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          "w-8 h-8 rounded-lg bg-white border flex items-center justify-center shrink-0",
                          activeRole === "owner"
                            ? "border-[#FECDCA] text-[#B45309]"
                            : "border-[#A7F3D0] text-[#0F5132]"
                        )}
                      >
                        {activeRole === "owner" ? (
                          <ChefHat className="w-4 h-4" />
                        ) : (
                          <UtensilsCrossed className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#101828] truncate">
                            {activeRole === "owner"
                              ? "Setting up as: Mess Owner"
                              : "Setting up as: Student / Diner"}
                          </span>
                          <Badge
                            variant={activeRole === "owner" ? "amber" : "neutral"}
                            size="sm"
                            className="text-[10px] px-1.5 py-0 h-4 shrink-0"
                          >
                            {activeRole === "owner" ? "Owner" : "Student"}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-[#475467] truncate mt-0.5">
                          {activeRole === "owner"
                            ? "Managing kitchen headcounts, QR payments & menus"
                            : "Ordering meals, skipping before cutoff & khata"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsChangingRole(true)}
                      className="text-xs font-semibold text-[#0F5132] hover:text-[#0B3D26] underline shrink-0 select-none ml-1"
                    >
                      Change role
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-[#344054] block">
                      How will you use MessKhata?
                    </label>
                    {isRoleExplicit && (
                      <button
                        type="button"
                        onClick={() => setIsChangingRole(false)}
                        className="text-xs text-[#667085] hover:text-[#101828] underline"
                      >
                        Keep selection
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Option: Student / Customer */}
                    <div
                      onClick={() => {
                        setActiveRole("customer");
                        if (isRoleExplicit) setIsChangingRole(false);
                      }}
                      className={cn(
                        "p-4 rounded-xl border text-left cursor-pointer transition-all relative flex flex-col justify-between",
                        activeRole === "customer"
                          ? "border-[#0F5132] bg-[#ECFDF3] shadow-xs ring-2 ring-[#0F5132]"
                          : "border-[#D0D5DD] bg-white hover:border-[#98A2B3]"
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="w-8 h-8 rounded-lg bg-white border border-[#E4E7EC] flex items-center justify-center text-[#0F5132]">
                            <UtensilsCrossed className="w-4 h-4" />
                          </div>
                          {activeRole === "customer" && (
                            <CheckCircle2 className="w-5 h-5 text-[#0F5132]" />
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-[#101828]">
                          I eat at a mess
                        </h3>
                        <p className="text-[11px] text-[#475467] mt-1 leading-snug">
                          Student or working professional. Mark skips before cutoff &amp; track passbook.
                        </p>
                      </div>
                      <Badge variant="neutral" size="sm" className="mt-3 w-fit">
                        Student / Diner
                      </Badge>
                    </div>

                    {/* Option: Mess Owner */}
                    <div
                      onClick={() => {
                        setActiveRole("owner");
                        if (isRoleExplicit) setIsChangingRole(false);
                      }}
                      className={cn(
                        "p-4 rounded-xl border text-left cursor-pointer transition-all relative flex flex-col justify-between",
                        activeRole === "owner"
                          ? "border-[#0F5132] bg-[#ECFDF3] shadow-xs ring-2 ring-[#0F5132]"
                          : "border-[#D0D5DD] bg-white hover:border-[#98A2B3]"
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="w-8 h-8 rounded-lg bg-white border border-[#E4E7EC] flex items-center justify-center text-[#B45309]">
                            <ChefHat className="w-4 h-4" />
                          </div>
                          {activeRole === "owner" && (
                            <CheckCircle2 className="w-5 h-5 text-[#0F5132]" />
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-[#101828]">
                          I run a mess
                        </h3>
                        <p className="text-[11px] text-[#475467] mt-1 leading-snug">
                          Mess owner or manager. Get live kitchen headcounts, collect UPI dues, manage menu.
                        </p>
                      </div>
                      <Badge variant="amber" size="sm" className="mt-3 w-fit">
                        Mess Owner
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit CTA */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full mt-2"
                isLoading={isSubmitting}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {t("completeProfile")}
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
            </form>
          </Card>

          <div className="text-center text-xs text-[#667085] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0F5132]" />
            <span>Profile stored securely with private account encryption</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-[#667085] border-t border-[#E4E7EC] bg-white">
        &copy; 2026 MessKhata. Designed for Indian tiffin services.
      </footer>
    </div>
  );
}
