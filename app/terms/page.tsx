import React from "react";
import Link from "next/link";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Card } from "@/components/ui/Card";
import { Scale, Clock, IndianRupee, ShieldAlert, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Service | MessKhata",
  description:
    "MessKhata Terms of Service. Clear, plain-language terms for mess owners and student customers.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] py-8 px-4 sm:px-6 antialiased">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Navigation & Brand Header */}
        <div className="flex items-center justify-between">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <MessKhataLogo size="md" withBadge />
          </Link>
          <Link
            href="/"
            className="text-xs font-bold text-[#0F5132] hover:text-[#0B3D26] flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
        </div>

        {/* Title Card */}
        <Card className="p-6 sm:p-8 border-[#FEDF89] bg-white shadow-xs">
          <div className="flex items-center gap-2.5 text-[#B45309] mb-3">
            <Scale className="w-6 h-6 text-[#B45309]" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Terms & Conditions
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#101828] tracking-tight">
            Terms of Service
          </h1>
          <p className="text-xs text-[#667085] mt-1 font-numeric">
            Effective Date: 26 November 2026 • Governing Law: Republic of India
          </p>

          <div className="mt-6 space-y-6 text-sm text-[#344054] leading-relaxed">
            <section>
              <h2 className="text-base font-bold text-[#101828] flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-[#0F5132]" />
                1. Meal Cutoff & Kitchen Preparation Rules
              </h2>
              <p>
                To prevent food wastage and support accurate kitchen planning, all meal skips
                and portion size adjustments must be submitted before the mess owner&apos;s configured
                cutoff time (Asia/Kolkata timezone):
              </p>
              <ul className="list-disc pl-5 mt-2 space-y-1 text-xs sm:text-sm">
                <li>
                  Skips submitted before cutoff qualify for skip credits or billing exemption
                  according to the mess&apos;s declared plan policy.
                </li>
                <li>
                  Once cutoff has passed, kitchen preparation has commenced and the meal cannot
                  be marked as skipped by the student.
                </li>
                <li>
                  Mess owners retain discretionary override capabilities for verified emergency cases.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#101828] flex items-center gap-2 mb-2">
                <IndianRupee className="w-4 h-4 text-[#0F5132]" />
                2. Billing Plans, Ledgers, and Payments
              </h2>
              <p>
                MessKhata acts as a digital khata and record-keeping platform between independent
                mess owners and their student members:
              </p>
              <ul className="list-disc pl-5 mt-2 space-y-1 text-xs sm:text-sm">
                <li>
                  All currency balances are calculated in integer paise to eliminate rounding errors.
                </li>
                <li>
                  MessKhata does not custody client funds or act as an intermediary payment gateway.
                  Payments are settled directly between students and owners via UPI or Cash.
                </li>
                <li>
                  Once verified and recorded by the owner, payment ledger entries are immutable.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#101828] flex items-center gap-2 mb-2">
                <ShieldAlert className="w-4 h-4 text-[#0F5132]" />
                3. User Responsibilities & Acceptable Use
              </h2>
              <p>
                Users agree not to attempt to circumvent tenant isolation, forge server-side
                timestamps, abuse OTP dispatch endpoints, or submit fraudulent payment claims.
                Violations result in immediate membership termination and permanent IP bans.
              </p>
            </section>

            <section className="pt-4 border-t border-[#E4E7EC] text-xs text-[#667085]">
              By registering or using MessKhata as an owner or student, you signify agreement to these
              terms. Questions can be addressed to <strong>legal@messkhata.in</strong>.
            </section>
          </div>
        </Card>
      </div>
    </div>
  );
}
