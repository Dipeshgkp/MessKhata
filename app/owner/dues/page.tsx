"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AppShell } from "@/components/layout/AppShell";
import { resolveOwnerMess, OwnerAuthContext } from "@/lib/domain/authGuards";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  formatPaise,
  rupeesToPaise,
} from "@/lib/domain/currency";
import {
  calculateKhataBalance,
  formatWhatsAppReminderMessage,
  generateDuesCsv,
  LedgerItem,
  PaymentMethod,
} from "@/lib/domain/billing";
import { recordPaymentAction } from "@/app/actions/ownerActions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { getTodayIST, formatDatePartsIST, addDaysIST } from "@/lib/utils/date";
import {
  Search,
  Download,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  PlusCircle,
  ReceiptText,
  FileText,
  Copy,
  ChevronRight,
  Sparkles,
  Calendar,
} from "lucide-react";

function subtractOneMonthClampedIST(dateStr: string): string {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);

  month -= 1;
  if (month < 1) {
    month = 12;
    year -= 1;
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(day, daysInMonth);
  return `${year}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

function formatCycleDateRange(startDateStr: string, endDateStr: string): string {
  try {
    const sDate = new Date(`${startDateStr}T12:00:00+05:30`);
    const eDate = new Date(`${endDateStr}T12:00:00+05:30`);
    const sFormatted = new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    }).format(sDate);
    const eFormatted = new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    }).format(eDate);
    return `${sFormatted} – ${eFormatted}`;
  } catch {
    return `${startDateStr} to ${endDateStr}`;
  }
}

interface MemberDuesRecord {
  id: string;
  name: string;
  phone: string;
  roomNote?: string;
  planName: string;
  planType: "monthly" | "weekly" | "pay_per_meal";
  cyclePricePaise?: number;
  lastPaymentDate?: string;
  lastPaymentAmountPaise?: number;
  lastPaymentMethod?: PaymentMethod;
  startDate?: string;
  nextBillingDate?: string;
  billingCycleLabel?: string;
  ledger: LedgerItem[];
}

const SEED_DUES_MEMBERS: MemberDuesRecord[] = [];
export default function OwnerDuesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0F5132]" />
        </div>
      }
    >
      <OwnerDuesContent />
    </Suspense>
  );
}

function OwnerDuesContent() {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [authCtx, setAuthCtx] = useState<OwnerAuthContext | null>(null);
  const [members, setMembers] = useState<MemberDuesRecord[]>([]);
  const [messDetails, setMessDetails] = useState<{
    name: string;
    upiId: string;
    billingCycleType?: "calendar_first" | "joining_anniversary";
  }>({ name: "My Mess", upiId: "" });
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "overdue" | "clear" | "advance">("all");

  const fetchDues = React.useCallback(async (activeMessId: string) => {
    const supabase = createClient();
    const { data: mems } = await supabase
      .from("memberships")
      .select("id, status, join_note, start_date, next_billing_date, plans(name, type, price_paise), profiles:customer_id(full_name, phone)")
      .eq("mess_id", activeMessId);

    if (mems && mems.length > 0) {
      const [ledgerRes, mealsRes] = await Promise.all([
        supabase.from("ledger_entries").select("*").eq("mess_id", activeMessId),
        supabase
          .from("meal_entries")
          .select("id, membership_id, date, status, price_paise_snapshot, override_note")
          .eq("mess_id", activeMessId)
          .in("status", ["eaten"]),
      ]);
      const allLedger = ledgerRes.data || [];
      const allMeals = mealsRes.data || [];

      const liveDues: MemberDuesRecord[] = (mems as any[]).map((m) => {
        const memberLedger: LedgerItem[] = allLedger
          .filter((tx: any) => tx.membership_id === m.id)
          .map((tx: any) => ({
            id: tx.id,
            membershipId: tx.membership_id,
            type: tx.type,
            amountPaise: tx.amount_paise,
            date: tx.date,
            note: tx.note || "",
            method: tx.method,
            createdAt: tx.created_at,
          }));

        // If pay-per-meal, synthesize eaten meals as charges only if no explicit charges exist in ledger_entries
        const isPayPerMeal = m.plans?.type === "pay_per_meal";
        const hasExistingCharges = memberLedger.some((tx) => tx.type === "charge");
        if (isPayPerMeal && !hasExistingCharges) {
          const memberMeals = allMeals.filter((me: any) => me.membership_id === m.id);
          memberMeals.forEach((me: any) => {
            memberLedger.push({
              id: `meal-charge-${me.id}`,
              membershipId: m.id,
              type: "charge",
              amountPaise: me.price_paise_snapshot || 8000,
              date: me.date,
              note: me.override_note || "Daily Meal Consumption",
              createdAt: me.date,
            });
          });
        }

        // Sort newest first
        memberLedger.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const lastPay = memberLedger.find((l) => l.type === "payment");

        return {
          id: m.id,
          name: m.profiles?.full_name || "Student Member",
          phone: m.profiles?.phone || "",
          roomNote: m.join_note || undefined,
          planName: m.plans?.name || "Pay As You Eat",
          planType: (m.plans?.type as any) || "monthly",
          cyclePricePaise: m.plans?.price_paise || 280000,
          lastPaymentDate: lastPay?.date,
          lastPaymentAmountPaise: lastPay?.amountPaise,
          lastPaymentMethod: lastPay?.method,
          startDate: m.start_date,
          nextBillingDate: m.next_billing_date,
          ledger: memberLedger,
        };
      });

      if (liveDues.length > 0) setMembers(liveDues);
    } else {
      setMembers([]);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then((ctx) => {
      if (!ctx) return;
      setAuthCtx(ctx);
      const activeMessId = ctx.activeMess.id;

      supabase
        .from("messes")
        .select("name, upi_id, billing_cycle_type")
        .eq("id", activeMessId)
        .maybeSingle()
        .then(({ data: mess }) => {
          if (mess) {
            setMessDetails({
              name: (mess as any).name || ctx.activeMess.name || "My Mess",
              upiId: (mess as any).upi_id || "",
              billingCycleType: (mess as any).billing_cycle_type || "calendar_first",
            });
          }
        });

      fetchDues(activeMessId);
    });
  }, [router, fetchDues]);

  // Realtime subscription for ledger_entries and memberships
  useEffect(() => {
    if (!authCtx?.activeMess.id) return;
    const activeMessId = authCtx.activeMess.id;
    const supabase = createClient();

    const channelName = `realtime-dues-${activeMessId}-${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "ledger_entries",
          filter: `mess_id=eq.${activeMessId}`,
        },
        () => {
          fetchDues(activeMessId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [authCtx?.activeMess.id, fetchDues]);

  // Record Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedMemberForPayment, setSelectedMemberForPayment] = useState<MemberDuesRecord | null>(null);
  const [paymentAmountRupees, setPaymentAmountRupees] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [paymentDate, setPaymentDate] = useState(() => getTodayIST());
  const [paymentNote, setPaymentNote] = useState("");

  // Ledger Detail Drawer State
  const [isLedgerDrawerOpen, setIsLedgerDrawerOpen] = useState(false);
  const [selectedMemberForLedger, setSelectedMemberForLedger] = useState<MemberDuesRecord | null>(null);

  // WhatsApp Reminder Drawer State
  const [isWaDrawerOpen, setIsWaDrawerOpen] = useState(false);
  const [selectedMemberForWa, setSelectedMemberForWa] = useState<MemberDuesRecord | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);
  const [actionSuccessToast, setActionSuccessToast] = useState<string | null>(null);

  // Compute balance for each member
  const enrichedMembers = useMemo(() => {
    const today = getTodayIST();
    const currentMonthPrefix = today.substring(0, 7); // e.g. "2026-11"
    const currentMonthStart = `${currentMonthPrefix}-01`;

    return members.map((m) => {
      const balanceInfo = calculateKhataBalance(m.ledger);

      let prevMonthChargesPaise = 0;
      let prevMonthCreditsPaise = 0;
      let prevMonthPaymentsPaise = 0;
      let currMonthChargesPaise = 0;

      let regularPaise = 0;
      let specialPaise = 0;
      let skipsPaise = 0;
      let paidPaise = 0;

      for (const tx of m.ledger) {
        const isPrevMonth = tx.date < currentMonthStart;
        if (tx.type === "charge") {
          const note = (tx.note || "").toLowerCase();
          if (note.includes("special") || note.includes("chicken") || note.includes("paneer")) {
            specialPaise += tx.amountPaise;
          } else {
            regularPaise += tx.amountPaise;
          }

          if (isPrevMonth) {
            prevMonthChargesPaise += tx.amountPaise;
          } else {
            currMonthChargesPaise += tx.amountPaise;
          }
        } else if (tx.type === "credit") {
          skipsPaise += tx.amountPaise;
          if (isPrevMonth) prevMonthCreditsPaise += tx.amountPaise;
        } else if (tx.type === "payment") {
          paidPaise += tx.amountPaise;
          if (isPrevMonth) prevMonthPaymentsPaise += tx.amountPaise;
        }
      }

      const prevMonthFinalBillPaise = Math.max(0, prevMonthChargesPaise - prevMonthCreditsPaise - prevMonthPaymentsPaise);

      let billingCycleLabel = `${t("billingCycleLabel")}: ${t("cycleFirstOfMonth")}`;
      if (messDetails.billingCycleType === "joining_anniversary" && m.nextBillingDate) {
        const cycleStart = subtractOneMonthClampedIST(m.nextBillingDate);
        const cycleEnd = addDaysIST(m.nextBillingDate, -1);
        const rangeStr = formatCycleDateRange(cycleStart, cycleEnd);
        const nextParts = formatDatePartsIST(m.nextBillingDate);
        billingCycleLabel = `Cycle: ${rangeStr} • ${t("nextBillingDateLabel")}: ${nextParts.dayNum} ${nextParts.monthShort}`;
      }

      return {
        ...m,
        balanceInfo,
        prevMonthFinalBillPaise,
        currMonthChargesPaise,
        billingCycleLabel,
        itemizedSummary: {
          regularPaise,
          specialPaise,
          skipsPaise,
          paidPaise,
          previousMonthPaise: prevMonthFinalBillPaise,
          currentMonthPaise: currMonthChargesPaise,
        },
      };
    });
  }, [members, messDetails.billingCycleType, t]);

  // Top 3 KPIs
  const kpis = useMemo(() => {
    let totalBilled = 0;
    let totalCollected = 0;
    let totalPendingDues = 0;

    for (const m of enrichedMembers) {
      totalBilled += m.balanceInfo.totalChargesPaise;
      totalCollected += m.balanceInfo.totalPaymentsPaise;
      if (m.balanceInfo.balancePaise > 0) {
        totalPendingDues += m.balanceInfo.balancePaise;
      }
    }

    return {
      totalBilled,
      totalCollected,
      totalPendingDues,
    };
  }, [enrichedMembers]);

  // Filtered members
  const filteredMembers = useMemo(() => {
    return enrichedMembers.filter((m) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        (m.roomNote && m.roomNote.toLowerCase().includes(q));

      if (!matchesQuery) return false;

      if (filterTab === "overdue") return m.balanceInfo.isDue;
      if (filterTab === "clear") return m.balanceInfo.isClear;
      if (filterTab === "advance") return m.balanceInfo.isAdvance;
      return true;
    });
  }, [enrichedMembers, searchQuery, filterTab]);

  // Handle Export CSV
  const handleExportCsv = () => {
    const exportRows = enrichedMembers.map((m) => ({
      name: m.name,
      phone: m.phone,
      planName: m.planName,
      balancePaise: m.balanceInfo.balancePaise,
      status: m.balanceInfo.isDue
        ? "Due"
        : m.balanceInfo.isAdvance
        ? "Advance"
        : "Clear",
      lastPaymentDate: m.lastPaymentDate,
      note: m.roomNote,
    }));

    const csvContent = generateDuesCsv(exportRows);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `MessKhata_Dues_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Open Record Payment Modal
  const openPaymentModal = (member: MemberDuesRecord) => {
    const balanceInfo = calculateKhataBalance(member.ledger);
    setSelectedMemberForPayment(member);
    setPaymentAmountRupees(
      balanceInfo.balancePaise > 0
        ? (balanceInfo.balancePaise / 100).toString()
        : ""
    );
    setPaymentMethod("upi");
    setPaymentDate(getTodayIST());
    setPaymentNote("");
    setIsPaymentModalOpen(true);
  };

  // Submit Payment Record
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberForPayment) return;

    const amountPaise = rupeesToPaise(paymentAmountRupees);
    if (amountPaise <= 0) return;

    const newLedgerEntry: LedgerItem = {
      id: `pay-${Date.now()}`,
      membershipId: selectedMemberForPayment.id,
      type: "payment",
      amountPaise,
      date: paymentDate,
      note: paymentNote.trim() || `Payment via ${paymentMethod.toUpperCase()}`,
      method: paymentMethod,
      createdAt: new Date().toISOString(),
    };

    setMembers((prev) =>
      prev.map((m) => {
        if (m.id === selectedMemberForPayment.id) {
          return {
            ...m,
            lastPaymentDate: paymentDate,
            lastPaymentAmountPaise: amountPaise,
            lastPaymentMethod: paymentMethod,
            ledger: [...m.ledger, newLedgerEntry],
          };
        }
        return m;
      })
    );

    setIsPaymentModalOpen(false);
    setActionSuccessToast(`Recorded ${formatPaise(amountPaise)} for ${selectedMemberForPayment.name}`);
    setTimeout(() => setActionSuccessToast(null), 4000);

    // Persist immutable ledger entry
    await recordPaymentAction({
      membershipId: selectedMemberForPayment.id,
      amountPaise,
      method: paymentMethod,
      date: paymentDate,
      note: paymentNote.trim() || `Owner dues collection for ${selectedMemberForPayment.name}`,
    });
  };

  // Open WhatsApp Reminder Drawer
  const openWhatsAppDrawer = (member: MemberDuesRecord) => {
    setSelectedMemberForWa(member);
    setIsWaDrawerOpen(true);
  };

  // Open Ledger Drawer
  const openLedgerDrawer = (member: MemberDuesRecord) => {
    setSelectedMemberForLedger(member);
    setIsLedgerDrawerOpen(true);
  };

  return (
    <AppShell
      role="owner"
      activeTab="dues"
      messName={authCtx?.activeMess?.name || messDetails.name}
      messCode={authCtx?.activeMess?.joinCode || ""}
      userName={authCtx?.profile?.fullName || "Mess Owner"}
    >
      <div className="space-y-6">
        {/* Toast Notification */}
        {actionSuccessToast && (
          <div className="fixed top-4 right-4 z-50 bg-[#0F5132] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 text-[#A7F3D0]" />
            <span className="text-sm font-semibold">{actionSuccessToast}</span>
          </div>
        )}

        {/* Header with Title and CSV Export */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              Khata & Dues
            </h1>
            <p className="text-sm text-[#475467] mt-0.5">
              Track collections, record cash/UPI payments, and send polite WhatsApp reminders
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            leftIcon={<Download className="w-4 h-4 text-[#0F5132]" />}
            className="self-start sm:self-auto border-[#D0D5DD] text-[#344054] font-bold hover:bg-[#F2F4F7] whitespace-nowrap shrink-0 min-h-[44px] px-3.5 select-none"
          >
            Export Dues CSV
          </Button>
        </div>

        {/* Top 3 KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Total Billed */}
          <Card className="p-4 border-[#E4E7EC] bg-white shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#475467]">
                Total Billed (Nov)
              </span>
              <ReceiptText className="w-4 h-4 text-[#667085]" />
            </div>
            <div className="mt-2 text-2xl font-black font-numeric tabular-nums text-[#101828]">
              {formatPaise(kpis.totalBilled)}
            </div>
            <div className="text-xs text-[#667085] mt-0.5">
              Across {enrichedMembers.length} active students
            </div>
          </Card>

          {/* Collected */}
          <Card className="p-4 border-[#A7F3D0] bg-[#ECFDF3]/40 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0F5132]">
                Total Collected
              </span>
              <CheckCircle2 className="w-4 h-4 text-[#0F5132]" />
            </div>
            <div className="mt-2 text-2xl font-black font-numeric tabular-nums text-[#0F5132]">
              {formatPaise(kpis.totalCollected)}
            </div>
            <div className="text-xs text-[#065F46] mt-0.5">
              Verified Cash & UPI payments
            </div>
          </Card>

          {/* Pending Dues */}
          <Card className="p-4 border-[#FEDF89] bg-[#FFFAEB]/60 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                Pending Dues
              </span>
              <AlertCircle className="w-4 h-4 text-[#B45309]" />
            </div>
            <div className="mt-2 text-2xl font-black font-numeric tabular-nums text-[#B45309]">
              {formatPaise(kpis.totalPendingDues)}
            </div>
            <div className="text-xs text-[#92400E] mt-0.5">
              Awaiting student settlement
            </div>
          </Card>
        </div>

        {/* Active Mess Billing Cycle Banner */}
        <div className="p-3.5 rounded-xl bg-white border border-[#E4E7EC] shadow-2xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#101828]">
                {messDetails.billingCycleType === "joining_anniversary"
                  ? t("billingCycleJoiningAnniversaryTitle")
                  : t("billingCycleCalendarFirstTitle")}
              </div>
              <div className="text-[11px] text-[#475467] mt-0.5">
                {messDetails.billingCycleType === "joining_anniversary"
                  ? t("billingCycleJoiningAnniversarySubtitle")
                  : t("billingCycleCalendarFirstSubtitle")}
              </div>
            </div>
          </div>
          <Badge variant="emerald" size="sm" className="hidden sm:inline-flex text-[10px] uppercase font-bold shrink-0">
            {messDetails.billingCycleType === "joining_anniversary" ? "Rolling 1 Month" : "1st of Month"}
          </Badge>
        </div>

        {/* Search & Filter Strip */}
        <div className="space-y-3">
          <Input
            placeholder="Search by student name, phone, or room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-[#98A2B3]" />}
            className="w-full bg-white"
          />

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setFilterTab("all")}
              className={`px-3 py-1.5 rounded-full border transition-all ${
                filterTab === "all"
                  ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                  : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              }`}
            >
              All ({enrichedMembers.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab("overdue")}
              className={`px-3 py-1.5 rounded-full border transition-all ${
                filterTab === "overdue"
                  ? "bg-[#B45309] text-white border-[#B45309] shadow-xs"
                  : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              }`}
            >
              Pending Dues ({enrichedMembers.filter((m) => m.balanceInfo.isDue).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab("clear")}
              className={`px-3 py-1.5 rounded-full border transition-all ${
                filterTab === "clear"
                  ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                  : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              }`}
            >
              Clear / Settled ({enrichedMembers.filter((m) => m.balanceInfo.isClear).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab("advance")}
              className={`px-3 py-1.5 rounded-full border transition-all ${
                filterTab === "advance"
                  ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                  : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              }`}
            >
              In Advance ({enrichedMembers.filter((m) => m.balanceInfo.isAdvance).length})
            </button>
          </div>
        </div>

        {/* Member Khata Cards List */}
        <div className="space-y-3">
          {filteredMembers.length === 0 ? (
            <Card className="p-8 text-center bg-white border-[#E4E7EC]">
              <FileText className="w-10 h-10 text-[#98A2B3] mx-auto mb-2" />
              <p className="text-sm font-bold text-[#101828]">No member khata records found</p>
              <p className="text-xs text-[#667085] mt-1">Try clearing your search query or filter tab.</p>
            </Card>
          ) : (
            filteredMembers.map((member) => {
              const { balanceInfo } = member;

              return (
                <Card
                  key={member.id}
                  className="p-4 border-[#E4E7EC] bg-white shadow-xs hover:border-[#D0D5DD] transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    {/* Member Details */}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#101828] text-base">
                          {member.name}
                        </span>
                        <Badge variant="neutral" size="sm" className="text-xs">
                          {member.planName}
                        </Badge>
                      </div>

                      <div className="text-xs text-[#667085] mt-1 space-x-2">
                        <span>{member.phone}</span>
                        {member.roomNote && (
                          <>
                            <span>•</span>
                            <span className="text-[#344054] font-medium">{member.roomNote}</span>
                          </>
                        )}
                      </div>

                      {/* Last Payment Indicator */}
                      <div className="text-xs text-[#667085] mt-2 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#98A2B3]" />
                        {member.lastPaymentDate ? (
                          <span>
                            Last paid{" "}
                            <strong className="text-[#344054]">
                              {formatPaise(member.lastPaymentAmountPaise || 0)}
                            </strong>{" "}
                            on {member.lastPaymentDate} ({member.lastPaymentMethod?.toUpperCase()})
                          </span>
                        ) : (
                          <span className="text-[#98A2B3]">No payments recorded yet</span>
                        )}
                      </div>

                      {/* Active Billing Cycle */}
                      <div className="text-[11px] font-semibold text-[#0F5132] mt-1.5 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#0F5132]" />
                        <span>{(member as any).billingCycleLabel || `${t("billingCycleLabel")}: ${t("cycleFirstOfMonth")}`}</span>
                      </div>
                    </div>

                    {/* Balance Due Display */}
                    <div className="text-right flex-shrink-0">
                      <div
                        className={`text-xl font-black font-numeric tracking-tight ${
                          balanceInfo.isDue
                            ? "text-[#B45309]"
                            : balanceInfo.isAdvance
                            ? "text-[#0F5132]"
                            : "text-[#667085]"
                        }`}
                      >
                        {balanceInfo.isDue
                          ? formatPaise(balanceInfo.balancePaise)
                          : balanceInfo.isAdvance
                          ? `-${formatPaise(Math.abs(balanceInfo.balancePaise))}`
                          : "₹0"}
                      </div>
                      <div className="text-xs font-bold uppercase tracking-wider mt-0.5">
                        {balanceInfo.isDue ? (
                          <span className="text-[#B45309]">Due</span>
                        ) : balanceInfo.isAdvance ? (
                          <span className="text-[#0F5132]">In Advance</span>
                        ) : (
                          <span className="text-[#667085]">Settled</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 1st-of-Month Bill & Running Charges Breakdown Strip */}
                  <div className="mt-3 pt-3 border-t border-[#F2F4F7] grid grid-cols-3 gap-2 text-center bg-[#F8FAFC] p-2 rounded-lg border border-[#EAECF0]">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#667085] truncate">
                        {t("previousMonthFinalBill")}
                      </div>
                      <div className="text-xs font-black font-numeric text-[#101828] mt-0.5">
                        {formatPaise((member as any).prevMonthFinalBillPaise || 0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#667085] truncate">
                        {t("currentMonthRunningCharges")}
                      </div>
                      <div className="text-xs font-black font-numeric text-[#475467] mt-0.5">
                        {formatPaise((member as any).currMonthChargesPaise || 0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#667085] truncate">
                        {t("totalNetDueLabel")}
                      </div>
                      <div className={`text-xs font-black font-numeric mt-0.5 ${balanceInfo.isDue ? "text-[#B45309]" : "text-[#0F5132]"}`}>
                        {balanceInfo.isDue ? formatPaise(balanceInfo.balancePaise) : "₹0"}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons Strip */}
                  <div className="mt-3 pt-2 border-t border-[#F2F4F7] flex items-center justify-between gap-2 flex-wrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openLedgerDrawer(member)}
                      leftIcon={<FileText className="w-3.5 h-3.5 text-[#667085]" />}
                      className="text-xs font-bold text-[#475467] hover:bg-[#F2F4F7]"
                    >
                      View Passbook
                    </Button>

                    <div className="flex items-center gap-2">
                      {/* WhatsApp Reminder (enabled if due) */}
                      {balanceInfo.isDue && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openWhatsAppDrawer(member)}
                          leftIcon={<Send className="w-3.5 h-3.5 text-[#0F5132]" />}
                          className="text-xs font-bold border-[#A7F3D0] text-[#0F5132] hover:bg-[#ECFDF3]"
                        >
                          {t("sendBillOnWhatsApp")}
                        </Button>
                      )}

                      {/* Record Payment Button */}
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openPaymentModal(member)}
                        leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
                        className="text-xs font-bold bg-[#0F5132] hover:bg-[#0B3D26] text-white"
                      >
                        Record Payment
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {/* 1. RECORD PAYMENT BOTTOMSHEET MODAL */}
        <BottomSheet
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          title="Record Payment"
        >
          {selectedMemberForPayment && (
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="p-3 bg-[#F9FAFB] rounded-lg border border-[#EAECF0] flex items-center justify-between">
                <div>
                  <div className="font-bold text-[#101828] text-sm">
                    {selectedMemberForPayment.name}
                  </div>
                  <div className="text-xs text-[#667085]">
                    {selectedMemberForPayment.planName}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#667085]">Current Balance</div>
                  <div className="text-sm font-black font-numeric text-[#B45309]">
                    {calculateKhataBalance(selectedMemberForPayment.ledger).formattedBalance} Due
                  </div>
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">
                  Amount Received (₹) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base font-bold text-[#667085]">
                    ₹
                  </span>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="e.g. 2800"
                    value={paymentAmountRupees}
                    onChange={(e) => setPaymentAmountRupees(e.target.value)}
                    className="pl-8 text-lg font-bold font-numeric"
                    required
                  />
                </div>
              </div>

              {/* Payment Method Pills */}
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">
                  Payment Mode
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["upi", "cash", "other"] as PaymentMethod[]).map((method) => {
                    const isSelected = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`py-2 px-3 text-xs font-bold rounded-lg border text-center uppercase tracking-wider transition-all ${
                          isSelected
                            ? "bg-[#0F5132] text-white border-[#0F5132] shadow-xs"
                            : "bg-white text-[#344054] border-[#D0D5DD] hover:bg-[#F2F4F7]"
                        }`}
                      >
                        {method === "upi" ? "UPI / GPay" : method === "cash" ? "Cash" : "Other"}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date Input */}
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">
                  Payment Date
                </label>
                <Input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="font-numeric"
                  required
                />
              </div>

              {/* Note / Reference Input */}
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">
                  Note / Reference (Optional)
                </label>
                <Input
                  type="text"
                  placeholder="e.g. GPay UPI Ref 92837482, or Cash collected by cook"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsPaymentModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold"
                >
                  Save Payment Entry
                </Button>
              </div>
            </form>
          )}
        </BottomSheet>

        {/* 2. WHATSAPP REMINDER DRAWER */}
        <BottomSheet
          isOpen={isWaDrawerOpen}
          onClose={() => setIsWaDrawerOpen(false)}
          title="Send WhatsApp Reminder"
        >
          {selectedMemberForWa && (
            <div className="space-y-4">
              <div className="text-xs text-[#475467]">
                Preview message before sending to{" "}
                <strong className="text-[#101828]">{selectedMemberForWa.name}</strong> ({selectedMemberForWa.phone}):
              </div>

              {/* Preview Bubble */}
              {(() => {
                const bal = calculateKhataBalance(selectedMemberForWa.ledger);
                const reminder = formatWhatsAppReminderMessage({
                  customerName: selectedMemberForWa.name,
                  phone: selectedMemberForWa.phone,
                  messName: messDetails.name,
                  balancePaise: bal.balancePaise,
                  upiId: messDetails.upiId || undefined,
                  cycleMonth: "Current Month",
                  language,
                  itemizedSummary: (selectedMemberForWa as any).itemizedSummary,
                });

                return (
                  <>
                    <div className="p-3.5 bg-[#ECFDF3] rounded-xl border border-[#A7F3D0] text-xs font-mono text-[#0F5132] whitespace-pre-wrap leading-relaxed">
                      {reminder.rawMessage}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          navigator.clipboard.writeText(reminder.rawMessage);
                          setCopiedToast(true);
                          setTimeout(() => setCopiedToast(false), 2500);
                        }}
                        leftIcon={<Copy className="w-4 h-4 text-[#344054]" />}
                        className="flex-1 font-bold text-xs"
                      >
                        {copiedToast ? "Copied to Clipboard!" : "Copy Text"}
                      </Button>

                      <Button
                        type="button"
                        variant="primary"
                        onClick={() => {
                          window.open(reminder.waLink, "_blank");
                          setIsWaDrawerOpen(false);
                        }}
                        leftIcon={<Send className="w-4 h-4" />}
                        className="flex-1 font-bold text-xs bg-[#0F5132] hover:bg-[#0B3D26] text-white"
                      >
                        Open WhatsApp
                      </Button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </BottomSheet>

        {/* 3. MEMBER LEDGER PASSBOOK DRAWER */}
        <BottomSheet
          isOpen={isLedgerDrawerOpen}
          onClose={() => setIsLedgerDrawerOpen(false)}
          title="Member Khata Audit"
        >
          {selectedMemberForLedger && (
            <div className="space-y-4">
              {/* Member Summary Header */}
              <div className="p-3 bg-[#F9FAFB] rounded-xl border border-[#EAECF0] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[#101828] text-sm">
                    {selectedMemberForLedger.name}
                  </h3>
                  <p className="text-xs text-[#667085]">
                    {selectedMemberForLedger.phone} • {selectedMemberForLedger.planName}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#667085]">Balance Due</div>
                  <div className="text-base font-black font-numeric text-[#B45309]">
                    {calculateKhataBalance(selectedMemberForLedger.ledger).formattedBalance}
                  </div>
                </div>
              </div>

              {/* Ledger Entries List */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#344054] uppercase tracking-wider">
                  Transaction Audit Trail
                </span>

                <div className="divide-y divide-[#EAECF0] border border-[#EAECF0] rounded-xl bg-white overflow-hidden">
                  {selectedMemberForLedger.ledger.map((entry) => {
                    const isCreditOrPayment =
                      entry.type === "payment" || entry.type === "credit";

                    return (
                      <div key={entry.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant={
                                entry.type === "payment"
                                  ? "emerald"
                                  : entry.type === "credit"
                                  ? "blue"
                                  : "amber"
                              }
                              size="sm"
                              className="uppercase tracking-wider font-bold text-[10px]"
                            >
                              {entry.type}
                            </Badge>
                            <span className="font-numeric text-[#667085]">{entry.date}</span>
                          </div>
                          <div className="text-[#344054] font-medium mt-1">
                            {entry.note || `Entry (${entry.type})`}
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <div
                            className={`font-black font-numeric text-sm ${
                              isCreditOrPayment ? "text-[#0F5132]" : "text-[#B45309]"
                            }`}
                          >
                            {isCreditOrPayment ? "-" : "+"}
                            {formatPaise(entry.amountPaise)}
                          </div>
                          {entry.method && (
                            <span className="text-[10px] text-[#98A2B3] uppercase">
                              via {entry.method}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Close Button */}
              <div className="pt-2">
                <Button
                  variant="secondary"
                  className="w-full font-bold text-xs"
                  onClick={() => setIsLedgerDrawerOpen(false)}
                >
                  Close Passbook
                </Button>
              </div>
            </div>
          )}
        </BottomSheet>
      </div>
    </AppShell>
  );
}
