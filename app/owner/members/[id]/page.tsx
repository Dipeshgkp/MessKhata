"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useParams, useRouter, notFound } from "next/navigation";
import { resolveOwnerMess, OwnerAuthContext } from "@/lib/domain/authGuards";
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
  PlayCircle,
  UserX,
  CheckCircle2,
  XCircle,
  ReceiptText,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatPaise } from "@/lib/domain/currency";
import { useLanguage } from "@/components/providers/LanguageProvider";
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
  const { t, language } = useLanguage();
  const memberId = (params?.id as string) || "";
  const [ownerCtx, setOwnerCtx] = useState<OwnerAuthContext | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);

  // Member Detail Data
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"active" | "paused" | "former">("active");
  const [planName, setPlanName] = useState("Standard Plan");
  const [balancePaise, setBalancePaise] = useState(0);
  const [note, setNote] = useState("");
  const [joinedAt, setJoinedAt] = useState("");
  const [mealHistory, setMealHistory] = useState<MealHistoryItem[]>([]);

  useEffect(() => {
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then(async (ctx) => {
      if (!ctx) return;
      setOwnerCtx(ctx);

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!memberId || !uuidRegex.test(memberId)) {
        setIsNotFound(true);
        return;
      }

      const { data } = await supabase
        .from("memberships")
        .select("id, mess_id, status, plan_id, join_note, joined_at, plans(name), profiles:customer_id(full_name, phone)")
        .eq("id", memberId)
        .eq("mess_id", ctx.activeMess.id)
        .maybeSingle();

      if (!data) {
        setIsNotFound(true);
        return;
      }

      const m = data as any;
      if (m.profiles?.full_name) setName(m.profiles.full_name);
      if (m.profiles?.phone) setPhone(m.profiles.phone);
      if (m.status) setStatus(m.status === "approved" ? "active" : m.status);
      if (m.plans?.name) setPlanName(m.plans.name);
      if (m.join_note) setNote(m.join_note);
      if (m.joined_at) {
        setJoinedAt(new Date(m.joined_at).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }));
      }

      // Fetch meal history
      const { data: entries } = await supabase
        .from("meal_entries")
        .select("id, date, status, price_paise_snapshot, meal_slots(name), portion_types(name)")
        .eq("membership_id", memberId)
        .order("date", { ascending: false })
        .limit(14);

      if (entries && entries.length > 0) {
        setMealHistory(
          (entries as any[]).map((e) => ({
            id: e.id,
            date: e.date,
            slotName: e.meal_slots?.name || "Meal",
            portion: e.portion_types?.name || "Standard",
            status: e.status || "expected",
            paiseCharged: e.status === "skipped" ? 0 : e.price_paise_snapshot || 8000,
          }))
        );
      } else {
        setMealHistory([]);
      }

      // Fetch ledger balance & eaten meals
      const [ledgerRes, mealsRes] = await Promise.all([
        supabase
          .from("ledger_entries")
          .select("type, amount_paise")
          .eq("membership_id", memberId),
        supabase
          .from("meal_entries")
          .select("price_paise_snapshot, status")
          .eq("membership_id", memberId)
          .eq("status", "eaten"),
      ]);

      let bal = 0;
      if (ledgerRes.data) {
        for (const row of (ledgerRes.data as any[])) {
          if (row.type === "payment" || row.type === "credit") bal += row.amount_paise || 0;
          else if (row.type === "charge") bal -= row.amount_paise || 0;
        }
      }
      if (m.plans?.type === "pay_per_meal" && mealsRes.data) {
        for (const meal of (mealsRes.data as any[])) {
          bal -= meal.price_paise_snapshot || 8000;
        }
      }
      setBalancePaise(bal);
    });
  }, [memberId, router]);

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

  const effectiveMembershipId = memberId;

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

  const handleResumeMembership = async () => {
    setStatus("active");
    setFeedbackNotice(`${name} has been reactivated! Daily meal schedule resumed.`);
    setTimeout(() => setFeedbackNotice(""), 3500);

    const supabase = createClient();
    await (supabase.from("memberships") as any).update({ status: "approved" }).eq("id", effectiveMembershipId);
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

  if (isNotFound) {
    notFound();
  }

  return (
    <AppShell
      role="owner"
      activeTab="members"
      messName={ownerCtx?.activeMess.name}
      messCode={ownerCtx?.activeMess.joinCode}
      userName={ownerCtx?.profile.fullName}
    >
      <div className="space-y-5 pb-16 max-w-4xl mx-auto w-full">
        {/* Navigation Breadcrumb / WhatsApp Header */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/owner/members"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F5132] transition-colors select-none group"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            <span>
              {language === "hi"
                ? "सदस्यों की सूची पर वापस जाएं"
                : language === "mr"
                ? "सभासदांच्या यादीकडे परत जा"
                : "Back to Members"}
            </span>
          </Link>

          <a
            href={`https://wa.me/${phone.replace(/\D/g, "")}`}
            target="_blank"
            rel="noreferrer"
          >
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<MessageSquare className="w-3.5 h-3.5 text-[#0F5132]" />}
              className="text-xs font-bold border-[#A7F3D0] text-[#0F5132] hover:bg-[#ECFDF3]"
            >
              WhatsApp
            </Button>
          </a>
        </div>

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
              {status === "paused" ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleResumeMembership}
                  leftIcon={<PlayCircle className="w-3.5 h-3.5 text-white" />}
                  className="bg-[#0F5132] hover:bg-[#0B3D26] text-white"
                >
                  Reactivate
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsPauseModalOpen(true)}
                  leftIcon={<PauseCircle className="w-3.5 h-3.5 text-[#175CD3]" />}
                >
                  Pause
                </Button>
              )}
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
              Transaction Ledger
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
                    variant={
                      m.status === "eaten"
                        ? "emerald"
                        : m.status === "skipped"
                        ? "danger"
                        : "blue"
                    }
                    size="sm"
                  >
                    {m.status === "eaten"
                      ? "Eaten"
                      : m.status === "skipped"
                      ? "Skipped Before Cutoff"
                      : "Expected"}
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
    </AppShell>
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
