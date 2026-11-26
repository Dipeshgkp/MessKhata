import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Eye, FileText, UserCheck, Trash2, Mail } from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "Privacy Policy | MessKhata",
  description:
    "MessKhata Privacy Policy. Full compliance with India's Digital Personal Data Protection (DPDP) Act and Information Technology Act.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2">
            <MessKhataLogo size="sm" withBadge />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/"
              className="text-xs font-bold text-[#0F5132] hover:text-[#0B3D26] flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-20 space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] text-[#0F5132] text-xs font-bold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            DPDP Act &amp; IT Act Compliant
          </div>
          <h1 className="text-3xl font-black text-[#101828] tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-[#667085] mt-1 font-numeric">
            Last Updated: November 26, 2026 • Governing Laws: Digital Personal Data Protection (DPDP) Act, 2023 &amp; Information Technology Act, 2000 (India)
          </p>
        </div>

        <Card className="p-6 sm:p-8 bg-white border-[#E4E7EC] shadow-xs space-y-6 text-sm text-[#344054] leading-relaxed">
          {/* 1. Exact Data Collected */}
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#0F5132]" />
              1. Exact Personal Data We Collect
            </h2>
            <p>
              MessKhata collects only minimal personal data strictly necessary to facilitate boarding operations, daily meal scheduling, and ledger accounting:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Student Identifiers:</strong> Full Name, verified 10-digit <code>+91</code> mobile number, email address, and optional room/hostel note submitted during registration.
              </li>
              <li>
                <strong>Mess Operator Identifiers:</strong> Business name, owner name, verified phone number, physical kitchen address, and mess UPI ID with optional standee QR image.
              </li>
              <li>
                <strong>Dietary &amp; Attendance Records:</strong> Daily meal attendance (eaten, expected, skipped), diet portion selections (Half Diet, Full Diet, or Custom Special Thalis), and planned leave/pause dates.
              </li>
              <li>
                <strong>Financial Ledger History:</strong> Transactional logs of meal charges, skip credits, and owner-verified payment receipts recorded in Indian Rupees (INR). We <em>never</em> ask for, collect, or store bank account passwords, debit/credit card CVVs, or UPI PINs.
              </li>
            </ul>
          </section>

          {/* 2. Purpose & Strict Tenant Isolation */}
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#0F5132]" />
              2. Purpose of Processing &amp; Strict Multi-Tenant Isolation
            </h2>
            <p>
              Your data is collected and processed solely for the following specified operational purposes:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>Providing mess owners with accurate daily headcounts to prepare the right quantity of food and minimize food waste.</li>
              <li>Maintaining a transparent, double-entry passbook ledger between students and their enrolled mess.</li>
              <li>
                <strong>Private Per-Mess Account Isolation:</strong> Every mess account is strictly isolated. Owner A can never view students, menus, or financial balances belonging to Owner B. Student 1 can never access Student 2&apos;s passbook.
              </li>
              <li>
                <strong>Zero Commercial Selling:</strong> We never sell, rent, monetize, or trade user data to third-party data brokers, telemarketers, or advertising networks.
              </li>
            </ul>
          </section>

          {/* 3. Communication & WhatsApp Deep Links */}
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#0F5132]" />
              3. WhatsApp Integration &amp; Service Notifications
            </h2>
            <p>
              When payment reminders, cook slips, or daily menus are shared via WhatsApp, MessKhata generates pre-composed standard <code>wa.me</code> deep links executed directly on your device. Messages are sent through your device&apos;s WhatsApp application; MessKhata does not send automated spam broadcasts.
            </p>
          </section>

          {/* 4. Data Retention & User Deletion Rights (DPDP Act) */}
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-[#B42318]" />
              4. Data Retention &amp; Right to Erasure (DPDP Act)
            </h2>
            <p>
              Under the Digital Personal Data Protection Act, 2023, users maintain full control over their personal data:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Student Account Deletion:</strong> Students can request complete data erasure directly from <Link href="/customer/account" className="text-[#0F5132] font-semibold underline">My Account</Link>. If all outstanding mess dues are cleared (balance = ₹0), your personal identifiers will be permanently purged from active tables.
              </li>
              <li>
                <strong>Statutory Accounting Exception:</strong> Historical ledger transactions and invoice slips are retained in anonymized format for statutory tax and accounting audit compliance required under Indian law.
              </li>
              <li>
                <strong>Mess Archival:</strong> Mess owners may archive their mess profile and remove member associations once all customer accounts are settled.
              </li>
            </ul>
          </section>

          {/* 5. Grievance Officer & Redressal Mechanism */}
          <section className="space-y-2 p-4 bg-[#F9FAFB] rounded-xl border border-[#E4E7EC]">
            <h2 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0F5132]" />
              5. Grievance Redressal &amp; Data Protection Officer
            </h2>
            <p className="text-xs sm:text-sm">
              In accordance with the Information Technology Act, 2000, and rules made thereunder, the contact details of the designated Grievance Officer for MessKhata are provided below:
            </p>
            <div className="mt-2 text-xs space-y-1 text-[#344054]">
              <p><strong>Designation:</strong> Data Protection &amp; Grievance Redressal Officer</p>
              <p><strong>Entity:</strong> MessKhata Software Solutions</p>
              <p><strong>Location:</strong> Pune, Maharashtra, Republic of India</p>
              <p>
                <strong>Official Support &amp; Grievance Desk:</strong>{" "}
                <Link
                  href="/support"
                  className="font-bold text-[#0F5132] underline hover:text-[#0B3D26]"
                >
                  Submit a Support / Grievance Ticket (/support)
                </Link>
              </p>
              <p>
                <strong>Direct Email:</strong>{" "}
                <a
                  href="mailto:support@messkhata.in"
                  className="font-bold text-[#0F5132] underline hover:text-[#0B3D26]"
                >
                  support@messkhata.in
                </a>
              </p>
              <p className="text-[11px] text-[#667085] mt-1">
                All data access requests, rectification requests, or grievances will be acknowledged within 48 hours and resolved within 30 days as mandated under Indian IT Rules.
              </p>
            </div>
          </section>
        </Card>
      </main>
    </div>
  );
}
