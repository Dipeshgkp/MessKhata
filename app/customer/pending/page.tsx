"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  CheckCircle2,
  Phone,
  AlertTriangle,
  ArrowLeft,
  XCircle,
  Building2,
  CalendarDays,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { createClient } from "@/lib/supabase/client";
import { cancelJoinRequestAction } from "@/app/actions/customerActions";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";

export default function CustomerPendingPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [pendingMembershipId, setPendingMembershipId] = useState<string | undefined>(undefined);
  const [membershipData, setMembershipData] = useState<{
    messName: string;
    messPhone: string;
    planName: string;
    portions: Record<string, string>;
    note: string;
    joinedAt: string;
  }>({
    messName: "Your Mess",
    messPhone: "Shared on approval",
    planName: "Meal Plan",
    portions: {},
    note: "",
    joinedAt: "Today",
  });

  useEffect(() => {
    try {
      const stored = localStorage.getItem("messkhata_last_pending");
      if (stored) {
        setMembershipData((prev) => ({ ...prev, ...JSON.parse(stored) }));
      }
    } catch {
      // Keep mock default
    }

    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase
          .from("memberships")
          .select("id, mess_id, status, joined_at, messes(name, phone)")
          .eq("customer_id", user.id)
          .eq("status", "pending")
          .order("joined_at", { ascending: false })
          .limit(1)
          .maybeSingle()
          .then(async ({ data: mem }) => {
            if (mem) {
              const m = mem as any;
              setPendingMembershipId(m.id);
              setMembershipData((prev) => ({
                ...prev,
                messName: m.messes?.name || prev.messName,
                messPhone: m.messes?.phone || prev.messPhone,
              }));
            } else {
              // Check if user was already approved
              const { data: approved } = await supabase
                .from("memberships")
                .select("id")
                .eq("customer_id", user.id)
                .eq("status", "approved")
                .limit(1);

              if (approved && approved.length > 0) {
                router.replace("/customer/today");
              } else {
                router.replace("/join");
              }
            }
          });
      }
    });
  }, []);

  const handleConfirmCancel = async () => {
    // Persist deletion to Supabase memberships table
    await cancelJoinRequestAction({ membershipId: pendingMembershipId });
    if (pendingMembershipId) {
      localStorage.removeItem(`messkhata_membership_${pendingMembershipId}`);
    }
    localStorage.removeItem("messkhata_last_pending");
    setIsCancelModalOpen(false);
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="px-4 py-3.5 sm:px-6 border-b border-[#E4E7EC] bg-white sticky top-0 z-30">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Link href="/" className="hover:opacity-90">
            <MessKhataLogo size="sm" withBadge />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Badge variant="amber" size="sm" dot>
              {t("approvalPending")}
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-6 pb-20 space-y-5">
        {/* Waiting Card */}
        <Card elevated className="p-6 sm:p-8 space-y-6 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309] shadow-xs">
            <Clock className="w-7 h-7 animate-pulse" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-black text-[#101828] tracking-tight">
              Request Sent to {membershipData.messName}
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] max-w-sm mx-auto leading-relaxed">
              Your request is in the owner&apos;s approval queue. Once approved, your daily meal card will activate immediately.
            </p>
          </div>

          {/* Details Card */}
          <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] text-left text-xs space-y-2.5">
            <div className="flex justify-between py-1 border-b border-[#E4E7EC]">
              <span className="text-[#667085]">Status</span>
              <Badge variant="amber" size="sm">
                Awaiting Approval
              </Badge>
            </div>
            <div className="flex justify-between py-1 border-b border-[#E4E7EC]">
              <span className="text-[#667085]">Selected Plan</span>
              <span className="font-bold text-[#101828]">
                {membershipData.planName}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#E4E7EC]">
              <span className="text-[#667085]">Requested Plan</span>
              <span className="font-bold text-[#101828]">
                {membershipData.planName || "Pay As You Eat"}
              </span>
            </div>
            {membershipData.note && (
              <div className="py-1">
                <span className="text-[#667085] block mb-0.5">Note to Owner</span>
                <span className="font-medium text-[#101828]">
                  {membershipData.note}
                </span>
              </div>
            )}
          </div>

          {/* Owner Contact */}
          <div className="p-3.5 bg-white border border-[#E4E7EC] rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#0F5132]" />
              <span className="font-medium text-[#101828]">
                Mess Contact:{" "}
                <span className="font-numeric font-bold">{membershipData.messPhone}</span>
              </span>
            </div>
            <a
              href={`https://wa.me/${membershipData.messPhone.replace(/\D/g, "")}?text=Hi%2C%20I%20have%20sent%20a%20join%20request%20on%20MessKhata.`}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-[#0F5132] hover:underline"
            >
              WhatsApp Owner
            </a>
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
            <Button
              variant="secondary"
              size="lg"
              className="w-full text-[#B42318] hover:bg-[#FEF3F2] border-[#FECDCA]"
              onClick={() => setIsCancelModalOpen(true)}
              leftIcon={<XCircle className="w-4 h-4 text-[#B42318]" />}
            >
              Cancel Request
            </Button>
            <Link href="/" className="w-full">
              <Button variant="primary" size="lg" className="w-full">
                Back to Home
              </Button>
            </Link>
          </div>
        </Card>

        {/* Reassurance pill */}
        <div className="text-center text-xs text-[#667085] flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#0F5132]" />
          <span>Zero upfront charge until your membership is approved</span>
        </div>
      </main>

      {/* Cancel Confirmation BottomSheet */}
      <BottomSheet
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Cancel Join Request?"
        description={`Are you sure you want to cancel your membership request to ${membershipData.messName}?`}
      >
        <div className="space-y-4">
          <p className="text-xs text-[#475467] leading-relaxed">
            Your pending request will be deleted. You can re-apply anytime using the mess join code.
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setIsCancelModalOpen(false)}
            >
              Keep Waiting
            </Button>
            <Button
              variant="danger"
              size="lg"
              onClick={handleConfirmCancel}
            >
              Yes, Cancel
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
