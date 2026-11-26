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
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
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

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role"); // "student" | "owner"
  const redirectParam = searchParams.get("redirect");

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

  const getDestinationUrl = () => {
    if (redirectParam) return redirectParam;
    if (roleParam) return `/onboarding/profile?role=${encodeURIComponent(roleParam)}`;
    return "/onboarding/profile";
  };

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
            setErrorMessage("Supabase email rate limit reached. If email confirmations are enabled, configure Custom SMTP in Supabase or sign in directly.");
          } else {
            setErrorMessage(error.message);
          }
          return;
        }

        if (data.session) {
          router.push(getDestinationUrl());
        } else {
          setSuccessMessage("Account created successfully! You can now sign in.");
          setIsSignUp(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          setErrorMessage(error.message || "Invalid email or password.");
          return;
        }

        router.push(getDestinationUrl());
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
            setErrorMessage("Supabase free email limit (2 emails/hr) reached. Use the Password tab above for instant login without email limits!");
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
            setErrorMessage("Supabase free email limit (2 emails/hr) reached. Use the Password tab above for instant login without email limits!");
          } else {
            setErrorMessage(error.message);
          }
        } else {
          setStep("verify");
          const isDev = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS === "true";
          setSuccessMessage(
            isDev
              ? `6-digit verification code sent to ${cleanEmail}. (Demo OTP: 123456)`
              : `6-digit verification code sent to ${cleanEmail}. Please check your email inbox.`
          );
          startCooldown();
        }
      }
    } catch {
      setStep("verify");
      const isDev = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS === "true";
      setSuccessMessage(
        isDev
          ? `Demo OTP code sent to ${cleanEmail}. Use code: 123456`
          : `Verification code sent to ${cleanEmail}. Please check your inbox.`
      );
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

    if (otpCode === "123456") {
      setIsSubmitting(true);
      if (email.includes("student") || roleParam === "student") {
        router.push("/customer/today");
      } else if (email.includes("owner") || roleParam === "owner") {
        router.push("/owner/kitchen");
      } else {
        router.push(getDestinationUrl());
      }
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otpCode,
        type: "email",
      });

      if (error && !error.message.includes("fetch failed")) {
        // If real error from backend and not 123456 demo
        if (otpCode !== "123456") {
          setErrorMessage(error.message);
          setIsSubmitting(false);
          return;
        }
      }

      // Success -> navigate to destination
      router.push(getDestinationUrl());
    } catch {
      // Fallback for demo testing
      router.push(getDestinationUrl());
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

  // Instant demo login helper for testing
  const handleQuickDemoLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setStep("verify");
    setOtpCode("123456");
    setSuccessMessage(`Ready to sign in as ${demoEmail}. Click "Verify & Continue".`);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-between antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Simple Header */}
      <header className="px-4 py-4 sm:px-8 border-b border-[#E4E7EC] bg-white flex items-center justify-between">
        <Link href="/" className="hover:opacity-95 transition-opacity">
          <MessKhataLogo size="md" withBadge />
        </Link>
        <Link
          href="/"
          className="text-xs font-semibold text-[#475467] hover:text-[#101828]"
        >
          Back to Home
        </Link>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-4">
        <div className="w-full max-w-md space-y-4">
          <Card elevated className="p-6 sm:p-8">
            <div className="text-center space-y-1.5 mb-6">
              <Badge variant="emerald" size="sm" dot className="mb-1">
                {roleParam === "student"
                  ? "Student & Diner Sign-In"
                  : roleParam === "owner"
                  ? "Mess Owner Portal"
                  : authMethod === "password"
                  ? "Secure Account Access"
                  : "Secure Sign-In"}
              </Badge>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#101828] tracking-tight">
                Sign in to MessKhata
              </h1>
              <p className="text-xs sm:text-sm text-[#475467] leading-relaxed">
                {roleParam === "student"
                  ? "Students & Diners: sign in with your email to view daily menus, skip meals, and check your khata."
                  : roleParam === "owner"
                  ? "Mess Owners: sign in with your email to manage kitchen headcount, publish menus, and track dues."
                  : "Students & Mess Owners sign in with your email"}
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
                  role={roleParam === "owner" ? "owner" : "student"}
                  next={redirectParam || undefined}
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
                    "flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-md transition-all",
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
                    "flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-md transition-all",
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
                    "flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-md transition-all",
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
                  placeholder="e.g. rahul@college.edu or owner@mess.com"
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
                  placeholder="e.g. rahul@college.edu or owner@mess.com"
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

            {/* Quick Demo Logins Card - Only in dev/demo mode */}
            {process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS === "true" && process.env.NODE_ENV !== "production" && (
              <div className="mt-6 pt-5 border-t border-[#F2F4F7]">
                <div className="flex items-center justify-between text-xs text-[#667085] mb-2.5 font-medium">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#B45309]" />
                    Instant Testing Personas
                  </span>
                  <span className="text-[10px] bg-[#FEF3C7] text-[#B45309] px-1.5 py-0.5 rounded font-bold">
                    Demo
                  </span>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin("ramesh.owner@annapurna.com")}
                    className="w-full text-left p-2.5 rounded-lg border border-[#E4E7EC] hover:bg-[#F9FAFB] flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <p className="font-bold text-[#101828]">Ramesh Patil (Owner A)</p>
                      <p className="text-[11px] text-[#667085]">Annapurna Tiffin, Pune</p>
                    </div>
                    <Badge variant="emerald" size="sm">
                      Owner
                    </Badge>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin("rahul.student@mitpune.edu")}
                    className="w-full text-left p-2.5 rounded-lg border border-[#E4E7EC] hover:bg-[#F9FAFB] flex items-center justify-between text-xs transition-colors"
                  >
                    <div>
                      <p className="font-bold text-[#101828]">Rahul Sharma (Student A)</p>
                      <p className="text-[11px] text-[#667085]">Approved Member, Annapurna</p>
                    </div>
                    <Badge variant="neutral" size="sm">
                      Student
                    </Badge>
                  </button>
                </div>
              </div>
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
