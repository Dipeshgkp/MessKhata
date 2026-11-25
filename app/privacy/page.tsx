import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Eye, FileText } from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Card } from "@/components/ui/Card";

export const metadata = {
  title: "Privacy Policy | MessKhata",
  description: "Privacy Policy and Data Protection for MessKhata users.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <MessKhataLogo size="sm" withBadge />
          </Link>
          <Link
            href="/"
            className="text-xs font-bold text-[#0F5132] hover:text-[#0B3D26] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-20 space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] text-[#0F5132] text-xs font-bold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            Data Protection & Privacy
          </div>
          <h1 className="text-3xl font-black text-[#101828] tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-[#667085] mt-1 font-numeric">
            Last Updated: November 26, 2026 • Compliant with Information Technology Act (India)
          </p>
        </div>

        <Card className="p-6 bg-white border-[#E4E7EC] shadow-xs space-y-6 text-sm text-[#344054] leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828]">1. Information We Collect</h2>
            <p>
              MessKhata collects minimal, necessary information to facilitate meal booking, dietary tracking, and ledger accounting between mess owners and students:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li><strong>Profile Information:</strong> Full name, verified mobile number (+91), email address, and room/hostel note.</li>
              <li><strong>Mess Operations Data:</strong> Serving schedules, meal slot cutoffs, portion pricing (Half/Full), dietary preferences, and daily attendance records.</li>
              <li><strong>Ledger & Khata History:</strong> Immutable transaction records including meal charges, skip credits, and manual or UPI payment acknowledgments. We do not store banking passwords or UPI PINs.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828]">2. Multi-Tenant Isolation & Row Level Security</h2>
            <p>
              Each mess operates in an isolated tenant environment. Your personal dietary selections, attendance records, and financial ledger are strictly protected by Postgres Row Level Security (RLS) policies. Only you and the designated owner of your registered mess have access to your khata passbook.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828]">3. WhatsApp & Notifications</h2>
            <p>
              When payment reminders or menu updates are shared via WhatsApp, MessKhata generates prefilled deep links (`wa.me`) handled directly by your device's WhatsApp application. We never send unsolicited spam or share your contact number with third-party advertisers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828]">4. Data Retention & Deletion</h2>
            <p>
              You may request an export or complete deletion of your profile and historical records at any time. Mess owners may archive former members while retaining accounting integrity for tax and double-entry auditing requirements.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#101828]">5. Contact Us</h2>
            <p>
              For questions regarding privacy practices or data rights, reach out to our privacy officer at{" "}
              <a href="mailto:privacy@messkhata.in" className="text-[#0F5132] font-semibold underline">
                privacy@messkhata.in
              </a>.
            </p>
          </section>
        </Card>
      </main>
    </div>
  );
}
