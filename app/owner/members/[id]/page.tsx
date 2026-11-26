"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Phone,
  MessageSquare,
  IndianRupee,
  CalendarDays,
  Clock,
  Layers,
  Edit2,
  PauseCircle,
  UserX,
  CheckCircle2,
  XCircle,
  ReceiptText,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatPaise } from "@/lib/domain/currency";
import { recordPaymentAction, removeMembershipAction } from "@/app/actions/ownerActions";
import { applyCustomerPauseAction } from "@/app/actions/customerActions";

interface MealHistoryItem {
  id: string;
  date: string;
  slotName: string;
  portion: string;
  status: "eaten" | "skipped" | "expected";
  paiseCharged: number;
}

function MemberDetailContent() {
  const params = useParams();
  const router = useRouter();
  const memberId = (params?.id as string) || "mem-rahul";

  // Mock Member Detail Data
  const [name, setName] = useState("Rahul Sharma");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [status, setStatus] = useState<"active" | "paused" | "former">("active");
  const [planName, setPlanName] = useState("Pay As You Eat (Per Meal)");
  const [balancePaise, setBalancePaise] = useState(200000); // ₹2,000 Advance
  const [note, setNote] = useState("Room 304, MIT Boys Campus, Pune");
  const [joinedAt, setJoinedAt] = useState("15 Oct 2026");

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("memberships")
      .select("id, status, plan_id, join_note, created_at, plans(name), profiles(full_name, phone)")
      .eq("id", memberId.startsWith("mem-") ? "a4000000-0000-0000-0000-000000000001" : memberId)
      .single()
      .then(({ data }) => {
        if (data) {
          const m = data as any;
          if (m.profiles?.full_name) setName(m.profiles.full_name);
          if (m.profiles?.phone) setPhone(m.profiles.phone);
          if (m.status) setStatus(m.status === "approved" ? "active" : m.status);
          if (m.plans?.name) setPlanName(m.plans.name);
          if (m.join_note) setNote(m.join_note);
        }
      });
  }, [memberId]);

  // Recent 7-14 Days Meal History
  const [mealHistory, setMealHistory] = useState<MealHistoryItem[]>([
    {
      id: "m-1",
      date: "2026-11-25",
      slotName: "Dinner",
      portion: "Full Diet",
      status: "eaten",
      paiseCharged: 8000,
    },
    {
      id: "m-2",
      date: "2026-11-25",
      slotName: "Lunch",
      portion: "Full Diet",
      status: "eaten",
      paiseCharged: 8000,
    },
    {
      id: "m-3",
      date: "2026-11-24",
      slotName: "Dinner",
      portion: "Full Diet",
      status: "skipped",
      paiseCharged: 0,
    },
    {
      id: "m-4",
      date: "2026-11-24",
      slotName: "Lunch",
      portion: "Full Diet",
      status: "eaten",
      paiseCharged: 8000,
    },
    {
      id: "m-5",
      date: "2026-11-23",
      slotName: "Dinner",
      portion: "Full Diet",
      status: "eaten",
      paiseCharged: 8000,
    },
    {
      id: "m-6",
      date: "2026-11-23",
      slotName: "Lunch",
      portion: "Full Diet",
      status: "skipped",
      paiseCharged: 0,
    },
    {
      id: "m-7",
      date: "2026-11-22",
      slotName: "Dinner (Special)",
      portion: "Chicken Thali",
      status: "eaten",
      paiseCharged: 12000,
    },
  ]);

  // Modal States
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [isPauseModalOpen, setIsPauseModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState("");

  // Pause Form State
  const [pauseFrom, setPauseFrom] = useState("2026-12-01");
  const [pauseTo, setPauseTo] = useState("2026-12-10");

  // Payment Form State
  const [paymentAmountRupees, setPaymentAmountRupees] = useState("1000");
  const [paymentMethod, setPaymentMethod] = useState("upi");

  const effectiveMembershipId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId)
      ? memberId
      : "a4000000-0000-0000-0000-000000000001";

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const paise = Math.round(parseFloat(paymentAmountRupees || "0") * 100);
    setBalancePaise((prev) => prev + paise);
    setIsPaymentModalOpen(false);
    setFeedbackNotice(`Recorded payment of ₹${paymentAmountRupees} via ${paymentMethod.toUpperCase()}.`);
    setTimeout(() => setFeedbackNotice(""), 3500);

    // Persist immutable ledger row
    await recordPaymentAction({
      membershipId: effectiveMembershipId,
      amountPaise: paise,
      method: paymentMethod as any,
      note: `Payment recorded by owner for ${name}`,
    });
  };

  const handleApplyPause = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("paused");
    setIsPauseModalOpen(false);
    setFeedbackNotice(`Member paused from ${pauseFrom} to ${pauseTo}. Daily orders frozen.`);
    setTimeout(() => setFeedbackNotice(""), 4000);

    // Persist pause interval and update meal entries
    await applyCustomerPauseAction({
      membershipId: effectiveMembershipId,
      fromDate: pauseFrom,
      toDate: pauseTo,
      reason: "Owner declared break",
    });
  };

  const handleConfirmRemove = async () => {
    setStatus("former");
    setIsRemoveModalOpen(false);
    setFeedbackNotice(`${name} has been removed and marked as Former Member.`);
    setTimeout(() => setFeedbackNotice(""), 3500);

    // Persist removal to Supabase memberships table and cancel future meals
    await removeMembershipAction({
      membershipId: effectiveMembershipId,
      reason: `Removed by owner from member profile`,
    });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/owner/members"
              className="p-1.5 rounded-lg border border-[#D0D5DD] hover:bg-[#F2F4F7] text-[#344054] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <span className="text-xs font-bold text-[#101828]">
              Member Details
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`https://wa.me/${phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
            >
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<MessageSquare className="w-3.5 h-3.5 text-[#0F5132]" />}
              >
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 pb-20 space-y-5">
        {feedbackNotice && (
          <Alert variant="success" onDismiss={() => setFeedbackNotice("")}>
            {feedbackNotice}
          </Alert>
        )}

        {/* Member Profile Overview Card */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#101828]">
                  {name}
                </h1>
                <Badge
                  variant={
                    status === "active"
                      ? "emerald"
                      : status === "paused"
                      ? "blue"
                      : "neutral"
                  }
                  size="sm"
                >
                  {status.toUpperCase()}
                </Badge>
              </div>

              <p className="text-xs text-[#475467] flex items-center gap-1.5 font-numeric mt-1">
                <Phone className="w-3.5 h-3.5 text-[#0F5132]" />
                <span className="font-semibold text-[#101828]">{phone}</span>
                <span>•</span>
                <span>Joined {joinedAt}</span>
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsPaymentModalOpen(true)}
                leftIcon={<Plus className="w-3.5 h-3.5 text-[#0F5132]" />}
              >
                Record Payment
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsPauseModalOpen(true)}
                leftIcon={<PauseCircle className="w-3.5 h-3.5 text-[#175CD3]" />}
              >
                Pause
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsPlanModalOpen(true)}
                leftIcon={<Edit2 className="w-3.5 h-3.5" />}
              >
                Plan
              </Button>
            </div>
          </div>

          {note && (
            <p className="text-xs text-[#667085] bg-[#F9FAFB] p-2.5 rounded-lg border border-[#E4E7EC]">
              Hostel Note: {note}
            </p>
          )}

          {/* Balance & Plan Highlight Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB]">
              <span className="text-xs text-[#667085] block font-medium">
                Current Khata Balance
              </span>
              <p
                className={`text-xl font-black font-numeric mt-1 ${
                  balancePaise >= 0 ? "text-[#0F5132]" : "text-[#B42318]"
                }`}
              >
                {formatPaise(balancePaise)}
              </p>
              <span className="text-[11px] text-[#667085]">
                {balancePaise >= 0 ? "Advance Available" : "Payment Due"}
              </span>
            </div>

            <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB]">
              <span className="text-xs text-[#667085] block font-medium">
                Active Plan
              </span>
              <p className="text-sm font-bold text-[#101828] mt-1">{planName}</p>
              <span className="text-[11px] text-[#0F5132] font-semibold">
                Per-meal billing
              </span>
            </div>

            <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB]">
              <span className="text-xs text-[#667085] block font-medium">
                Default Daily Diet
              </span>
              <p className="text-sm font-bold text-[#101828] mt-1">
                Lunch (Full) • Dinner (Full)
              </p>
              <span className="text-[11px] text-[#667085]">
                Auto-generates rolling 14 days
              </span>
            </div>
          </div>
        </Card>

        {/* Recent Meal Attendance History */}
        <Card elevated className="overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#F2F4F7] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-[#0F5132]" />
              <h3 className="text-sm font-bold text-[#101828]">
                Recent Meal History (Past 7 Days)
              </h3>
            </div>
            <span className="text-xs font-numeric font-medium text-[#667085]">
              Paise Ledger Audit
            </span>
          </div>

          <div className="divide-y divide-[#F2F4F7]">
            {mealHistory.map((m) => (
              <div
                key={m.id}
                className="p-3.5 sm:p-4 flex items-center justify-between text-xs hover:bg-[#F9FAFB] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      m.status === "eaten"
                        ? "bg-[#ECFDF3] text-[#0F5132]"
                        : "bg-[#FEF3F2] text-[#B42318]"
                    }`}
                  >
                    {m.status === "eaten" ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <span className="font-bold text-[#101828]">
                      {m.slotName} ({m.portion})
                    </span>
                    <span className="text-[#667085] block font-numeric text-[11px]">
                      {m.date}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`font-numeric font-bold block ${
                      m.paiseCharged > 0 ? "text-[#101828]" : "text-[#0F5132]"
                    }`}
                  >
                    {m.paiseCharged > 0 ? formatPaise(m.paiseCharged) : "₹0 (Skipped)"}
                  </span>
                  <Badge
                    variant={m.status === "eaten" ? "emerald" : "danger"}
                    size="sm"
                  >
                    {m.status === "eaten" ? "Eaten" : "Skipped Before Cutoff"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Danger Zone: Remove Member */}
        <div className="pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsRemoveModalOpen(true)}
            className="text-xs text-[#B42318] hover:bg-[#FEF3F2]"
            leftIcon={<UserX className="w-3.5 h-3.5 text-[#B42318]" />}
          >
            Remove Member / Mark Former
          </Button>
        </div>
      </main>

      {/* Record Payment BottomSheet */}
      <BottomSheet
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title={`Record Payment for ${name}`}
        description="Add cash or UPI advance payment to student's ledger."
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <Input
            label="Payment Amount (₹)"
            type="number"
            value={paymentAmountRupees}
            onChange={(e) => setPaymentAmountRupees(e.target.value)}
            leftIcon={<span className="font-bold text-xs">₹</span>}
            isMono
            required
            autoFocus
          />

          <Select
            label="Payment Mode"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            options={[
              { value: "upi", label: "PhonePe / GPay / UPI Transfer" },
              { value: "cash", label: "Cash Handover" },
              { value: "bank", label: "Bank Account Transfer" },
            ]}
          />

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setIsPaymentModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg">
              Confirm Payment
            </Button>
          </div>
        </form>
      </BottomSheet>

      {/* Pause Member BottomSheet */}
      <BottomSheet
        isOpen={isPauseModalOpen}
        onClose={() => setIsPauseModalOpen(false)}
        title={`Declare Pause for ${name}`}
        description="Daily meal slots will be marked as skipped automatically during this period with ₹0 debited."
      >
        <form onSubmit={handleApplyPause} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Pause From"
              type="date"
              value={pauseFrom}
              onChange={(e) => setPauseFrom(e.target.value)}
              required
            />
            <Input
              label="Pause To"
              type="date"
              value={pauseTo}
              onChange={(e) => setPauseTo(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setIsPauseModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg">
              Apply Pause
            </Button>
          </div>
        </form>
      </BottomSheet>

      {/* Change Plan BottomSheet */}
      <BottomSheet
        isOpen={isPlanModalOpen}
        onClose={() => setIsPlanModalOpen(false)}
        title={`Change Plan for ${name}`}
        description="Select a new billing plan for subsequent cycles."
      >
        <div className="space-y-4">
          <Select
            label="Billing Plan"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
            options={[
              { value: "Pay As You Eat (Per Meal)", label: "Pay As You Eat (Per Meal)" },
              { value: "Monthly Flat Package (₹2,800)", label: "Monthly Flat Package (₹2,800)" },
            ]}
          />

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setIsPlanModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                setIsPlanModalOpen(false);
                setFeedbackNotice("Plan updated successfully.");
                setTimeout(() => setFeedbackNotice(""), 3000);
              }}
            >
              Save Plan
            </Button>
          </div>
        </div>
      </BottomSheet>

      {/* Remove Confirmation Modal */}
      <BottomSheet
        isOpen={isRemoveModalOpen}
        onClose={() => setIsRemoveModalOpen(false)}
        title="Remove Member?"
        description={`Are you sure you want to remove ${name} from active membership?`}
      >
        <div className="space-y-4">
          <p className="text-xs text-[#475467]">
            This will cancel future rolling meal entries. Past passbook ledgers will remain preserved for audit.
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setIsRemoveModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="lg"
              onClick={handleConfirmRemove}
            >
              Yes, Remove
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}

export default function MemberDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] p-8 text-center text-xs text-[#667085]">
          Loading member details...
        </div>
      }
    >
      <MemberDetailContent />
    </Suspense>
  );
}
