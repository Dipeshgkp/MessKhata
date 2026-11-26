import React from "react";
import Link from "next/link";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Card } from "@/components/ui/Card";
import {
  Scale,
  Clock,
  IndianRupee,
  ShieldAlert,
  ArrowLeft,
  UtensilsCrossed,
  Gavel,
  CheckCircle2,
} from "lucide-react";

export const metadata = {
  title: "Terms of Service | MessKhata",
  description:
    "MessKhata Terms of Service. Clear, plain-language legal terms for mess owners and student customers in India.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] py-8 px-4 sm:px-6 antialiased">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Navigation & Brand Header */}
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <MessKhataLogo size="md" withBadge />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/"
              className="text-xs font-bold text-[#0F5132] hover:text-[#0B3D26] flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
          </div>
        </div>

        {/* Title Card */}
        <Card className="p-6 sm:p-8 border-[#FEDF89] bg-white shadow-xs">
          <div className="flex items-center gap-2.5 text-[#B45309] mb-3">
            <Scale className="w-6 h-6 text-[#B45309]" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Legal Agreement
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#101828] tracking-tight">
            Terms of Service
          </h1>
          <p className="text-xs text-[#667085] mt-1 font-numeric">
            Effective Date: 26 November 2026 • Governing Law: Republic of India (Pune, Maharashtra)
          </p>

          <div className="mt-6 space-y-6 text-sm text-[#344054] leading-relaxed">
            {/* 1. Platform Role & Non-Custodial Disclaimer */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-[#0F5132]" />
                1. Platform Role &amp; Non-Custodial Khata Disclaimer
              </h2>
              <p>
                MessKhata is purely a digital software platform providing mess management, meal headcount estimation, and ledger accounting software.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>
                  <strong>Non-Custodial Service:</strong> MessKhata does not hold, custody, handle, or escrow any funds. We are not a payment gateway, payment aggregator, or financial institution.
                </li>
                <li>
                  <strong>Direct Settlement:</strong> All financial settlements (whether paid via UPI or Cash) occur directly and exclusively between the registered student and the independent mess owner. MessKhata does not deduct commissions or mediate fund disbursements.
                </li>
                <li>
                  <strong>Ledger Accuracy:</strong> Currency entries are recorded in exact Indian currency (INR) to eliminate rounding discrepancies. Once recorded and verified by the mess owner, transaction entries form an immutable passbook ledger.
                </li>
              </ul>
            </section>

            {/* 2. Food Safety & Operational Disclaimer */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-[#0F5132]" />
                2. Food Safety, Hygiene &amp; Kitchen Operations Disclaimer
              </h2>
              <p>
                Each mess, tiffin center, and bhojanalay listed or hosted on MessKhata is independently owned, managed, and operated.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>
                  MessKhata is not a food business operator, caterer, or cloud kitchen. We do not prepare, inspect, or deliver meals.
                </li>
                <li>
                  MessKhata assumes zero liability for food quality, taste, hygiene, food adulteration, FSSAI compliance, allergic reactions, foodborne illness, kitchen closures, or schedule delays.
                </li>
                <li>
                  Any operational dispute regarding menu items, taste, portions, or physical kitchen conduct must be resolved directly with the respective mess management.
                </li>
              </ul>
            </section>

            {/* 3. Meal Cutoff & Server Time Rules */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0F5132]" />
                3. Meal Cutoffs &amp; Billing Rules (Asia/Kolkata IST)
              </h2>
              <p>
                To eliminate food waste and ensure fair daily kitchen planning, meal interactions adhere to strict server-enforced cutoff times:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>
                  <strong>Authoritative Server Clock:</strong> All meal skips, diet portion updates (Half/Full/Custom Special Thalis), and pause requests are evaluated against official Indian Standard Time (IST, <code>Asia/Kolkata</code>) recorded on our servers, not local device clocks.
                </li>
                <li>
                  <strong>Pre-Cutoff Exemption:</strong> Skips and pauses submitted prior to the mess&apos;s configured cutoff time guarantee complete billing exemption (₹0 charged or skip credit issued per the mess plan).
                </li>
                <li>
                  <strong>Post-Cutoff Lock:</strong> Once the declared cutoff time elapses, kitchen food preparation has commenced; meals are permanently locked and cannot be altered or skipped by students. Mess owners retain discretionary administrative override authority for emergency circumstances.
                </li>
              </ul>
            </section>

            {/* 4. Acceptable Use & Account Suspension */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#0F5132]" />
                4. Acceptable Use &amp; Account Suspension
              </h2>
              <p>
                Users pledge to utilize MessKhata in good faith for genuine boarding and mess management:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>
                  Prohibited activities include submitting fraudulent join requests, creating dummy student profiles, attempting to tamper with database security rules, flooding WhatsApp or OTP dispatch services, or recording fraudulent payment receipts.
                </li>
                <li>
                  MessKhata reserves the right to suspend or permanently deactivate accounts found violating these terms or engaging in abusive behavior towards mess operators or students.
                </li>
              </ul>
            </section>

            {/* 5. Governing Law & Jurisdiction */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
                <Gavel className="w-4 h-4 text-[#0F5132]" />
                5. Governing Law &amp; Jurisdiction
              </h2>
              <p>
                These Terms of Service shall be governed by, construed, and enforced in accordance with the laws of the Republic of India. In the event of any dispute arising out of or in connection with these terms, the courts of competent jurisdiction located in <strong>Pune, Maharashtra, India</strong> shall have exclusive jurisdiction.
              </p>
            </section>

            {/* Support & Contact */}
            <section className="pt-4 border-t border-[#E4E7EC] text-xs text-[#667085] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                By continuing to use MessKhata, you acknowledge and agree to these terms.
              </span>
              <div className="flex items-center gap-3">
                <Link
                  href="/support"
                  className="font-bold text-[#0F5132] hover:underline"
                >
                  Help &amp; Grievance Desk
                </Link>
                <span>•</span>
                <a
                  href="mailto:support@messkhata.in"
                  className="font-bold text-[#0F5132] hover:underline"
                >
                  support@messkhata.in
                </a>
              </div>
            </section>
          </div>
        </Card>
      </div>
    </div>
  );
}
