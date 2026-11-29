"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  KeyRound,
  Send,
  UserCheck,
  CheckCircle2,
  Lock,
  Store,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type AuthMethod = "otp" | "password" | "magic_link";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
          <div className="w-7 h-7 border-2 border-[#0F5132] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

function sanitizeRedirectPath(raw: string | null | undefined, fallback: string): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  // Safe URI decoding check
  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return fallback;
  }

  // Must start with a single slash and never '//' or '/\'
  if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.startsWith("/\\")) {
    return fallback;
  }

  // Reject any protocol schemes or data/script schemes
  const lower = decoded.toLowerCase();
  if (
    lower.includes("http:") ||
    lower.includes("https:") ||
    lower.includes("javascript:") ||
    lower.includes("data:") ||
    lower.includes("vbscript:")
  ) {
    return fallback;
  }

  return trimmed;
}

function LoginContent() {
  const router = useRouter();
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role"); // "student" | "owner"
  const rawRedirectParam = searchParams.get("redirect") || searchParams.get("next");
  const [selectedRole, setSelectedRole] = useState<"student" | "owner">(roleParam === "owner" ? "owner" : "student");

  React.useEffect(() => {
    if (roleParam === "owner") {
      setSelectedRole("owner");
    } else if (roleParam === "student") {
      setSelectedRole("student");
    }
  }, [roleParam]);

  const defaultDashboard = selectedRole === "owner" ? "/owner/kitchen" : "/customer/today";
  const redirectParam = rawRedirectParam ? sanitizeRedirectPath(rawRedirectParam, defaultDashboard) : null;

  const [authMethod, setAuthMethod] = useState<AuthMethod>("otp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<"input" | "verify">("input");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  const supabase = createClient();

  const resolvePostLoginDestination = async (userId?: string, fallbackRole: "student" | "owner" = selectedRole): Promise<string> => {
    if (userId) {
      try {
        const [profileRes, messesRes, memsRes] = await Promise.all([
          supabase.from("profiles").select("active_role").eq("id", userId).maybeSingle(),
          supabase.from("messes").select("id").eq("owner_id", userId).limit(1),
          supabase.from("memberships").select("id, status").eq("customer_id", userId),
        ]);

        const activeRole = (profileRes.data as any)?.active_role;
        const ownedMesses = messesRes.data || [];
        const hasOwnedMess = ownedMesses.length > 0;
        const mems = memsRes.data || [];
        const hasApproved = mems.some((m: any) => m.status === "approved" || m.status === "active");
        const hasPending = mems.some((m: any) => m.status === "pending");

        // 1. Existing mess owner -> kitchen
        if (hasOwnedMess) {
          if (
            redirectParam &&
            redirectParam.startsWith("/owner") &&
            redirectParam !== "/owner/setup" &&
            !redirectParam.startsWith("/owner/setup?")
          ) {
            return redirectParam;
          }
          return "/owner/kitchen";
        }

        // 2. Student with memberships -> student portal
        if (hasApproved) return "/customer/today";
        if (hasPending) return "/customer/pending";

        // 3. Owner with 0 messes and 0 student memberships -> setup wizard
        if (activeRole === "owner" || fallbackRole === "owner") {
          return "/owner/setup";
        }

        // 4. Default for student -> join
        if (redirectParam && !redirectParam.startsWith("/owner")) {
          return redirectParam;
        }
        return "/join";
      } catch (e) {
        console.warn("Could not determine user status:", e);
      }
    }

    if (redirectParam) return redirectParam;
    return fallbackRole === "owner" ? "/owner/setup" : "/join";
  };

  const getDestinationUrl = () => {
    if (redirectParam && redirectParam !== "/owner/setup") return redirectParam;
    if (selectedRole === "owner") return "/owner/kitchen";
    return "/join";
  };

  // Redirect already authenticated users away from /login
  React.useEffect(() => {
    let isMounted = true;
    async function checkExistingSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && isMounted) {
          const target = await resolvePostLoginDestination(session.user.id);
          if (isMounted) {
            router.replace(target);
          }
        }
      } catch (err) {
        // Continue displaying login form if session check fails
      }
    }
    checkExistingSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!password || password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (error) {
          if (error.message.toLowerCase().includes("rate limit") || error.message.toLowerCase().includes("over_email_send_rate_limit")) {
            setErrorMessage("Email delivery rate limit reached. Please wait a few minutes before trying again, or sign in directly if your account is already active.");
          } else {
            setErrorMessage(error.message);
          }
          return;
        }

        if (data.session) {
          const dest = await resolvePostLoginDestination(data.session.user.id, selectedRole);
          router.push(dest);
        } else {
          setSuccessMessage("Account created successfully! You can now sign in.");
          setIsSignUp(false);
        }
      } else {
        const { data: signInData, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          setErrorMessage(error.message || "Invalid email or password.");
          return;
        }

        const dest = await resolvePostLoginDestination(signInData.user?.id, selectedRole);
        router.push(dest);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Authentication failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (authMethod === "magic_link") {
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: {
            emailRedirectTo: `${window.location.origin}${getDestinationUrl()}`,
          },
        });

        if (error && !error.message.includes("fetch failed")) {
          if (error.message.toLowerCase().includes("rate limit") || error.message.toLowerCase().includes("over_email_send_rate_limit")) {
            setErrorMessage("Email verification rate limit reached. Please wait a few minutes before requesting another link, or sign in with your Password above.");
          } else {
            setErrorMessage(error.message);
          }
        } else {
          setSuccessMessage(
            `Magic Link sent to ${cleanEmail}! Click the link in your email to sign in.`
          );
        }
      } else {
        // Email OTP Flow
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
        });

        if (error && !error.message.includes("fetch failed")) {
          if (error.message.toLowerCase().includes("rate limit") || error.message.toLowerCase().includes("over_email_send_rate_limit")) {
            setErrorMessage("Email verification rate limit reached. Please wait a few minutes before requesting another code, or sign in using your Password above.");
          } else {
            setErrorMessage(error.message);
          }
        } else {
          setStep("verify");
          setSuccessMessage(`6-digit verification code sent to ${cleanEmail}. Please check your email inbox.`);
          startCooldown();
        }
      }
    } catch {
      setStep("verify");
      setSuccessMessage(`Verification code sent to ${cleanEmail}. Please check your inbox.`);
      startCooldown();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (otpCode.length < 6) {
      setErrorMessage("Please enter the complete 6-digit code.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: verifyData, error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otpCode,
        type: "email",
      });

      if (error && !error.message.includes("fetch failed")) {
        setErrorMessage(error.message || "Invalid or expired verification code. Please request a new one.");
        setIsSubmitting(false);
        return;
      }

      // Success -> navigate to destination
      const dest = await resolvePostLoginDestination(verifyData.user?.id, selectedRole);
      router.push(dest);
    } catch {
      setErrorMessage("Unable to verify code right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startCooldown = () => {
    setResendCooldown(30);
    const interval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-between antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Simple Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC]">
        <div className="flex items-center justify-between gap-2 px-3 sm:px-6 h-14 max-w-7xl mx-auto">
          <Link href="/" className="hover:opacity-95 transition-opacity shrink-0">
            <span className="sm:hidden">
              <MessKhataLogo size="sm" withBadge={false} />
            </span>
            <span className="hidden sm:inline-flex">
              <MessKhataLogo size="md" withBadge />
            </span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <LanguageSwitcher />
            <Link
              href="/"
              className="h-9 px-3 text-xs sm:text-sm font-semibold rounded-lg text-[#475467] hover:text-[#101828] hover:bg-slate-50 inline-flex items-center transition-colors"
            >
              {t("homeLink")}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-4">
        <div className="w-full max-w-md space-y-4">
          <Card elevated className="p-6 sm:p-8">
            {/* Explicit 2-Tab Role Selector */}
            <div className="grid grid-cols-2 p-1 bg-[#F2F4F7] rounded-xl mb-6 border border-[#E4E7EC]">
              <button
                type="button"
                onClick={() => setSelectedRole("student")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer min-h-[44px]",
                  selectedRole === "student"
                    ? "bg-white text-[#0F5132] shadow-xs"
                    : "text-[#667085] hover:text-[#101828]"
                )}
              >
                <UserCheck className="w-4 h-4" />
                <span>{t("tabStudent")}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole("owner")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer min-h-[44px]",
                  selectedRole === "owner"
                    ? "bg-white text-[#0F5132] shadow-xs"
                    : "text-[#667085] hover:text-[#101828]"
                )}
              >
                <Store className="w-4 h-4" />
                <span>{t("tabOwner")}</span>
              </button>
            </div>

            <div className="text-center space-y-1.5 mb-6">
              <Badge variant="emerald" size="sm" dot className="mb-1">
                {selectedRole === "owner" ? t("forOwners") : t("forStudents")}
              </Badge>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#101828] tracking-tight">
                {t("loginTitle")}
              </h1>
              <p className="text-xs sm:text-sm text-[#475467] leading-relaxed">
                {selectedRole === "owner"
                  ? t("ownerLoginNotice")
                  : t("studentLoginNotice")}
              </p>
            </div>

            {/* OAuth Error Alert */}
            {searchParams.get("error") === "google_auth_failed" && (
              <Alert variant="danger" className="mb-4">
                Google sign-in could not be completed. Please try again or use email verification below.
              </Alert>
            )}

            {/* Google OAuth Button */}
            {step === "input" && (
              <div className="space-y-4 mb-5">
                <GoogleSignInButton
                  role={selectedRole}
                  next={
                    (redirectParam && redirectParam !== "/owner/setup" && !redirectParam.startsWith("/owner/setup?"))
                      ? redirectParam
                      : (selectedRole === "owner" ? "/owner/kitchen" : "/join")
                  }
                  label={
                    selectedRole === "owner"
                      ? "Continue as Owner with Google"
                      : "Continue as Student with Google"
                  }
                  className="w-full"
                />

                <div className="relative flex items-center justify-center">
                  <div className="border-t border-[#E4E7EC] w-full" />
                  <span className="bg-white px-3 text-[11px] font-bold text-[#98A2B3] uppercase tracking-wider relative shrink-0">
                    Or continue with email
                  </span>
                  <div className="border-t border-[#E4E7EC] w-full" />
                </div>
              </div>
            )}

            {/* Method Tabs */}
            {step === "input" && (
              <div className="grid grid-cols-3 p-1 bg-[#F2F4F7] rounded-lg mb-5 border border-[#E4E7EC]">
                <button
                  type="button"
                  onClick={() => setAuthMethod("otp")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] text-xs font-bold rounded-md transition-all cursor-pointer",
                    authMethod === "otp"
                      ? "bg-white text-[#0F5132] shadow-xs"
                      : "text-[#667085] hover:text-[#101828]"
                  )}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Email OTP</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMethod("password")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] text-xs font-bold rounded-md transition-all cursor-pointer",
                    authMethod === "password"
                      ? "bg-white text-[#0F5132] shadow-xs"
                      : "text-[#667085] hover:text-[#101828]"
                  )}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Password</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMethod("magic_link")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] text-xs font-bold rounded-md transition-all cursor-pointer",
                    authMethod === "magic_link"
                      ? "bg-white text-[#0F5132] shadow-xs"
                      : "text-[#667085] hover:text-[#101828]"
                  )}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Magic Link</span>
                </button>
              </div>
            )}

            {/* Notifications / Alerts */}
            {errorMessage && (
              <Alert variant="danger" className="mb-4">
                {errorMessage}
              </Alert>
            )}
            {successMessage && (
              <Alert variant="success" className="mb-4">
                {successMessage}
              </Alert>
            )}

            {/* PASSWORD FLOW */}
            {step === "input" && authMethod === "password" ? (
              <form onSubmit={handlePasswordAuth} className="space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                  autoFocus
                />

                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter your password (min 6 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                  required
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isSubmitting}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {isSignUp ? "Create Account & Sign In" : "Sign In with Password"}
                </Button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSignUp(!isSignUp);
                      setErrorMessage("");
                      setSuccessMessage("");
                    }}
                    className="text-xs text-[#0F5132] font-semibold hover:underline"
                  >
                    {isSignUp
                      ? "Already have an account? Sign In with Password"
                      : "Need a new account? Create one with Password"}
                  </button>
                </div>
              </form>
            ) : step === "input" ? (
              /* OTP / MAGIC LINK FLOW */
              <form onSubmit={handleSendCode} className="space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                  autoFocus
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isSubmitting}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {authMethod === "otp" ? "Send 6-Digit Code" : "Send Magic Link"}
                </Button>
              </form>
            ) : (
              /* STEP 2: Verify OTP Code */
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-[#344054]">
                      Enter 6-Digit Verification Code
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setStep("input");
                        setOtpCode("");
                      }}
                      className="text-xs text-[#0F5132] font-semibold hover:underline"
                    >
                      Change email
                    </button>
                  </div>
                  <Input
                    type="text"
                    isMono
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    maxLength={6}
                    className="text-center text-lg tracking-[0.3em] font-bold"
                    autoFocus
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isSubmitting}
                  rightIcon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Verify &amp; Continue
                </Button>

                <div className="text-center pt-1">
                  {resendCooldown > 0 ? (
                    <p className="text-xs text-[#667085]">
                      Resend code in{" "}
                      <span className="font-numeric font-bold">{resendCooldown}s</span>
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendCode}
                      className="text-xs font-semibold text-[#0F5132] hover:underline"
                    >
                      Resend 6-digit code
                    </button>
                  )}
                </div>
              </form>
            )}
          </Card>

          <p className="text-center text-xs text-[#667085]">
            Trouble signing in?{" "}
            <Link href="/support" className="font-semibold text-[#0F5132] underline hover:text-[#0B3D26]">
              Contact Support
            </Link>
          </p>

          <p className="text-center text-[11px] text-[#667085]">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="font-semibold text-[#0F5132] underline hover:text-[#0B3D26]">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="font-semibold text-[#0F5132] underline hover:text-[#0B3D26]">
              Privacy Policy
            </Link>.
          </p>

          <div className="text-center text-xs text-[#667085] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0F5132]" />
            <span>Bank-grade account isolation and secure encryption</span>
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
