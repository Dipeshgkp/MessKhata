"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  HelpCircle,
  Mail,
  User,
  Phone,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  ArrowLeft,
  Send,
  MessageSquare,
  AlertCircle,
  FileText,
  KeyRound,
  IndianRupee,
  Bug,
  Trash2,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { createClient } from "@/lib/supabase/client";
import { submitSupportTicketAction } from "@/app/actions/support";
import { cn } from "@/lib/utils";

export default function SupportPage() {
  const [fullName, setFullName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"student" | "owner" | "visitor">("student");
  const [messCode, setMessCode] = useState("");
  const [category, setCategory] = useState<
    "login_otp" | "billing_khata" | "data_deletion" | "bug_report" | "other"
  >("login_otp");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submittedTicket, setSubmittedTicket] = useState<{
    code: string;
    email: string;
  } | null>(null);

  // Auto pre-fill if authenticated
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        if (user.email) setContactEmail(user.email);
        supabase
          .from("profiles")
          .select("full_name, phone, active_role")
          .eq("id", user.id)
          .single()
          .then(({ data: profile }) => {
            const p = profile as { full_name?: string | null; phone?: string | null; active_role?: string | null } | null;
            if (p) {
              if (p.full_name) setFullName(p.full_name);
              if (p.phone) setPhone(p.phone);
              if (p.active_role === "owner") setRole("owner");
              else if (p.active_role === "customer") setRole("student");
            }
          });
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!fullName.trim()) {
      setErrorMessage("Please enter your name.");
      return;
    }
    if (!contactEmail.trim() || !contactEmail.includes("@")) {
      setErrorMessage("Please provide a valid email address so we can reply.");
      return;
    }
    if (!subject.trim()) {
      setErrorMessage("Please enter a subject.");
      return;
    }
    if (message.trim().length < 10) {
      setErrorMessage("Please describe your issue in at least 10 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await submitSupportTicketAction({
        fullName,
        contactEmail,
        phone: phone.trim() || undefined,
        role,
        messCode: messCode.trim() || undefined,
        category,
        subject,
        message,
        honeypot,
      });

      setIsSubmitting(false);

      if (res.success && res.ticketCode) {
        setSubmittedTicket({
          code: res.ticketCode,
          email: contactEmail,
        });
      } else {
        setErrorMessage(res.message || "Something went wrong. Please try again.");
      }
    } catch {
      setIsSubmitting(false);
      setErrorMessage("Network error. Please try again or email support@messkhata.in directly.");
    }
  };

  const handleReset = () => {
    setSubmittedTicket(null);
    setSubject("");
    setMessage("");
    setErrorMessage("");
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <MessKhataLogo size="sm" withBadge />
          </Link>

          <Link
            href="/"
            className="text-xs font-bold text-[#0F5132] hover:text-[#0B3D26] flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Form Container */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-6 pb-20 space-y-6">
        {/* Page Title */}
        <div className="text-center sm:text-left space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] text-[#0F5132] text-xs font-bold">
            <HelpCircle className="w-3.5 h-3.5" />
            Support &amp; Grievance Redressal
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#101828] tracking-tight">
            How Can We Help You?
          </h1>
          <p className="text-xs sm:text-sm text-[#475467] max-w-xl">
            Have a question about your mess passbook, daily cutoffs, or account deletion? Submit a request and our support desk will respond within 24 hours.
          </p>
        </div>

        {/* Confirmation State */}
        {submittedTicket ? (
          <Card className="p-6 sm:p-8 bg-white border-[#A7F3D0] shadow-sm text-center space-y-5 animate-in fade-in">
            <div className="w-14 h-14 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] mx-auto">
              <CheckCircle2 className="w-7 h-7 text-[#0F5132]" />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#667085] uppercase tracking-wider block">
                Support Ticket Generated
              </span>
              <div className="text-2xl sm:text-3xl font-black font-numeric text-[#0F5132] tracking-tight">
                {submittedTicket.code}
              </div>
              <p className="text-xs text-[#475467] max-w-md mx-auto mt-2">
                We have received your grievance request. An instant notification has been logged, and our team will reply directly to{" "}
                <strong className="text-[#101828]">{submittedTicket.email}</strong>.
              </p>
            </div>

            <div className="p-3.5 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC] max-w-sm mx-auto text-xs text-[#344054] space-y-1 text-left">
              <div className="flex items-center gap-2 text-[#0F5132] font-bold">
                <Clock className="w-3.5 h-3.5" />
                <span>Expected Response: Within 24 hours</span>
              </div>
              <p className="text-[11px] text-[#667085]">
                Compliant with Information Technology (Intermediary Guidelines) Rules, 2021.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <Button
                variant="secondary"
                size="md"
                onClick={handleReset}
                className="w-full sm:w-auto text-xs font-bold"
              >
                Submit Another Request
              </Button>
              <Link href="/" className="w-full sm:w-auto">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full text-xs font-bold"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  Return to Home
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          /* Input Form */
          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMessage && (
              <Alert variant="danger" onDismiss={() => setErrorMessage("")}>
                {errorMessage}
              </Alert>
            )}

            {/* Hidden honeypot field for anti-bot trap */}
            <input
              type="text"
              name="website"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              tabIndex={-1}
              autoComplete="off"
            />

            <Card className="p-5 sm:p-6 bg-white border-[#E4E7EC] shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-[#101828] border-b border-[#F2F4F7] pb-2.5">
                Contact &amp; Role Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="Full Name *"
                  placeholder="e.g. Rahul Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  leftIcon={<User className="w-4 h-4 text-[#667085]" />}
                  required
                />

                <Input
                  label="Email for Reply *"
                  type="email"
                  placeholder="e.g. rahul@college.edu"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4 text-[#667085]" />}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="WhatsApp / Phone Number (Optional)"
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  leftIcon={<Phone className="w-4 h-4 text-[#667085]" />}
                />

                <Input
                  label="Mess Code (Optional)"
                  placeholder="e.g. ANNAP1 or SHIV09"
                  value={messCode}
                  onChange={(e) => setMessCode(e.target.value.toUpperCase())}
                  hint="Leave empty if not enrolled yet"
                />
              </div>

              {/* Role Segmented Selector */}
              <div>
                <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                  I am contacting as:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "student", label: "Student / Diner" },
                    { id: "owner", label: "Mess Owner" },
                    { id: "visitor", label: "Visitor / Other" },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRole(r.id as any)}
                      className={cn(
                        "h-11 rounded-lg border text-xs font-bold transition-all touch-target text-center px-2 select-none",
                        role === r.id
                          ? "bg-[#ECFDF3] border-[#0F5132] text-[#0F5132] ring-1 ring-[#0F5132]"
                          : "bg-white border-[#D0D5DD] text-[#475467] hover:bg-[#F9FAFB]"
                      )}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            {/* Issue Category & Content Card */}
            <Card className="p-5 sm:p-6 bg-white border-[#E4E7EC] shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-[#101828] border-b border-[#F2F4F7] pb-2.5">
                Issue Description
              </h2>

              {/* Category Dropdown */}
              <div>
                <label className="text-xs font-semibold text-[#344054] block mb-1.5">
                  Issue Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#D0D5DD] text-xs font-semibold text-[#101828] bg-white focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20 focus:border-[#0F5132] transition-all cursor-pointer"
                >
                  <option value="login_otp">Login / OTP Verification Issue</option>
                  <option value="billing_khata">Billing, Due Balance or Passbook Query</option>
                  <option value="data_deletion">Account / Personal Data Deletion (DPDP Act)</option>
                  <option value="bug_report">Report a Visual or Functional Bug</option>
                  <option value="other">General Question / Grievance Redressal</option>
                </select>
              </div>

              <Input
                label="Subject *"
                placeholder="Short summary of your question or issue"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={150}
                required
              />

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#344054]">
                    Message / Grievance Details *
                  </label>
                  <span className="text-[11px] text-[#667085] font-numeric">
                    {message.length} / 2000
                  </span>
                </div>
                <textarea
                  rows={5}
                  placeholder="Provide complete details including mess name, dates, or relevant transaction amounts so we can resolve your issue quickly..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                  className="w-full p-3 text-xs sm:text-sm text-[#101828] placeholder-[#98A2B3] bg-white border border-[#D0D5DD] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20 focus:border-[#0F5132] transition-all leading-relaxed"
                  required
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full h-12 text-sm font-bold mt-2"
                isLoading={isSubmitting}
                rightIcon={<Send className="w-4 h-4" />}
              >
                Submit Support Request
              </Button>
            </Card>

            <div className="text-center text-xs text-[#667085] flex flex-col sm:flex-row items-center justify-center gap-1.5 pt-1">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F5132]" />
                Direct grievance channel under IT Act, 2000
              </span>
              <span className="hidden sm:inline">•</span>
              <span>
                Or email directly to{" "}
                <a
                  href="mailto:support@messkhata.in"
                  className="font-bold text-[#0F5132] underline hover:text-[#0B3D26]"
                >
                  support@messkhata.in
                </a>
              </span>
            </div>
          </form>
        )}
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-[#667085] border-t border-[#E4E7EC] bg-white">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between px-4 gap-2">
          <span>&copy; 2026 MessKhata. Dedicated support for Indian mess services.</span>
          <div className="flex items-center gap-3">
            <Link href="/terms" className="hover:text-[#101828] hover:underline">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[#101828] hover:underline">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
