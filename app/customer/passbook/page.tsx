"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveCustomerMembership } from "@/lib/domain/authGuards";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatPaise } from "@/lib/domain/currency";
import { reportPaymentClaimAction } from "@/app/actions/customerActions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { formatDatePartsIST, addDaysIST } from "@/lib/utils/date";
import {
  calculateKhataBalance,
  LedgerItem,
  PaymentMethod,
} from "@/lib/domain/billing";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  QrCode,
  Receipt,
  ReceiptText,
  Sparkles,
  Calendar,
  UtensilsCrossed,
  Info,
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

interface CustomerPassbookData {
  messName: string;
  upiId: string;
  upiQrUrl?: string;
  planName: string;
  cyclePeriod: string;
  billingCycleType?: "calendar_first" | "joining_anniversary";
  billingCycleLabel?: string;
  ledger: LedgerItem[];
}

const INITIAL_CUSTOMER_PASSBOOK: CustomerPassbookData = {
  messName: "My Mess",
  upiId: "",
  planName: "Active Membership",
  cyclePeriod: "Current Month",
  ledger: [],
};

export default function CustomerPassbookPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0F5132]" />
        </div>
      }
    >
      <CustomerPassbookContent />
    </Suspense>
  );
}

function CustomerPassbookContent() {
  const router = useRouter();
  const { t } = useLanguage();
  const [data, setData] = useState<CustomerPassbookData>(INITIAL_CUSTOMER_PASSBOOK);
  const [filterType, setFilterType] = useState<"all" | "charges" | "payments" | "credits">("all");
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isNotifyPaidOpen, setIsNotifyPaidOpen] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [activeMessCode, setActiveMessCode] = useState("");
  const [activeUserName, setActiveUserName] = useState("");

  const [activeMembership, setActiveMembership] = useState<{ membershipId: string; messId: string } | null>(null);

  useEffect(() => {
    const supabase = createClient();

    async function loadPassbookData() {
      try {
        const authCtx = await resolveCustomerMembership(supabase, router);
        if (!authCtx) return;

        setActiveMessCode(authCtx.activeMembership.messCode);
        setActiveUserName(authCtx.profile.fullName);
        setActiveMembership({
          membershipId: authCtx.activeMembership.id,
          messId: authCtx.activeMembership.messId,
        });

        const { data: memData }: any = await supabase
          .from("messes")
          .select("name, upi_id, upi_qr_url, billing_cycle_type")
          .eq("id", authCtx.activeMembership.messId)
          .maybeSingle();

        const { data: membershipData }: any = await supabase
          .from("memberships")
          .select("start_date, next_billing_date")
          .eq("id", authCtx.activeMembership.id)
          .maybeSingle();

        const cycleType = memData?.billing_cycle_type || "calendar_first";
        let cycleLabel = "";
        if (cycleType === "joining_anniversary" && membershipData?.next_billing_date) {
          const nextDate = membershipData.next_billing_date;
          const cycleStart = subtractOneMonthClampedIST(nextDate);
          const cycleEnd = addDaysIST(nextDate, -1);
          const rangeStr = formatCycleDateRange(cycleStart, cycleEnd);
          const nextParts = formatDatePartsIST(nextDate);
          cycleLabel = `Cycle: ${rangeStr} • ${t("nextBillingDateLabel")}: ${nextParts.dayNum} ${nextParts.monthShort}`;
        } else {
          cycleLabel = `${t("billingCycleLabel")}: ${t("cycleFirstOfMonth")}`;
        }

        setData((prev) => ({
          ...prev,
          messName: memData?.name || authCtx.activeMembership.messName,
          upiId: memData?.upi_id || "",
          upiQrUrl: memData?.upi_qr_url || undefined,
          billingCycleType: cycleType,
          billingCycleLabel: cycleLabel,
        }));

        // Load Ledger Entries
        const { data: ledger } = await supabase
          .from("ledger_entries")
          .select("*")
          .eq("membership_id", authCtx.activeMembership.id)
          .order("date", { ascending: false });

        if (ledger) {
          const mapped: LedgerItem[] = (ledger as any[]).map((tx) => ({
            id: tx.id,
            membershipId: tx.membership_id,
            type: tx.type,
            amountPaise: tx.amount_paise,
            date: tx.date,
            note: tx.note || "",
            method: tx.method,
            createdAt: tx.created_at,
          }));
          setData((prev) => ({
            ...prev,
            ledger: mapped,
          }));
        }
      } catch (err) {
        console.warn("Failed to load customer passbook details:", err);
      }
    }

    loadPassbookData();
  }, [router]);

  // Self-report payment form state
  const [notifyAmount, setNotifyAmount] = useState("");
  const [notifyRef, setNotifyRef] = useState("");
  const [notifyMethod, setNotifyMethod] = useState<PaymentMethod>("upi");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Calculate balance
  const balanceInfo = useMemo(() => {
    return calculateKhataBalance(data.ledger);
  }, [data.ledger]);

  // Calculate itemized summary (Regular + Special - Skips - Paid)
  const itemizedSummary = useMemo(() => {
    let regularPaise = 0;
    let specialPaise = 0;
    let skipsPaise = 0;
    let paidPaise = 0;

    for (const tx of data.ledger) {
      if (tx.type === "charge") {
        const note = (tx.note || "").toLowerCase();
        if (note.includes("special") || note.includes("chicken") || note.includes("paneer")) {
          specialPaise += tx.amountPaise;
        } else {
          regularPaise += tx.amountPaise;
        }
      } else if (tx.type === "credit") {
        skipsPaise += tx.amountPaise;
      } else if (tx.type === "payment") {
        paidPaise += tx.amountPaise;
      }
    }

    return { regularPaise, specialPaise, skipsPaise, paidPaise };
  }, [data.ledger]);

  // Filtered transactions
  const filteredLedger = useMemo(() => {
    return data.ledger.filter((entry) => {
      if (filterType === "charges") return entry.type === "charge";
      if (filterType === "payments") return entry.type === "payment";
      if (filterType === "credits") return entry.type === "credit";
      return true;
    });
  }, [data.ledger, filterType]);

  // Copy UPI ID
  const handleCopyUpi = () => {
    navigator.clipboard.writeText(data.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  // Submit Self-Reported Payment (Persisted to Supabase)
  const handleNotifyOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    const paidPaise = Math.round(parseFloat(notifyAmount || "0") * 100);
    if (paidPaise > 0) {
      const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
      const pendingPaymentItem: LedgerItem = {
        id: `self-${Date.now()}`,
        membershipId: activeMembership?.membershipId || "mem-self",
        type: "payment",
        amountPaise: paidPaise,
        date: todayStr,
        note: `Self-reported payment: ${notifyRef || "Paid via " + notifyMethod.toUpperCase()} (Pending verification)`,
        method: notifyMethod,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        ledger: [pendingPaymentItem, ...prev.ledger],
      }));

      // Persist payment claim to Supabase
      await reportPaymentClaimAction({
        membershipId: activeMembership?.membershipId,
        messId: activeMembership?.messId,
        amountPaise: paidPaise,
        method: notifyMethod === "cash" ? "cash" : "upi",
        referenceNote: notifyRef || `Self-reported payment via ${notifyMethod.toUpperCase()}`,
      });
    }
    setIsNotifyPaidOpen(false);
    setToastMessage(`Payment of ₹${notifyAmount} notified to ${data.messName} for verification.`);
    setTimeout(() => setToastMessage(null), 4500);
  };

  // Download statement
  const handleDownloadStatement = () => {
    const lines = [
      `MessKhata Statement - ${data.messName}`,
      `Period: ${data.cyclePeriod}`,
      `Plan: ${data.planName}`,
      `Balance Due: ${balanceInfo.formattedBalance}`,
      `----------------------------------------`,
      `Date,Type,Amount (INR),Note,Method`,
      ...data.ledger.map(
        (l) =>
          `"${l.date}","${l.type}","${(l.amountPaise / 100).toFixed(2)}","${(l.note || "").replace(/"/g, '""')}","${l.method || ""}"`
      ),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Passbook_${data.cyclePeriod.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AppShell
      role="customer"
      activeTab="passbook"
      messName={data.messName}
      messCode={activeMessCode}
      userName={activeUserName}
    >
      <div className="space-y-5 max-w-lg mx-auto pb-10">
        {/* Toast */}
        {toastMessage && (
          <div className="fixed top-4 left-4 right-4 z-50 bg-[#0F5132] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 text-[#A7F3D0]" />
            <span className="text-xs font-semibold">{toastMessage}</span>
          </div>
        )}

        {/* Top Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              {t("passbookTitle")}
            </h1>
            <p className="text-xs text-[#475467] mt-0.5">
              {data.messName} • {data.cyclePeriod}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownloadStatement}
            leftIcon={<Download className="w-4 h-4 text-[#0F5132]" />}
            className="text-xs font-bold text-[#0F5132] hover:bg-[#ECFDF3]"
          >
            Statement
          </Button>
        </div>

        {/* Active Billing Cycle Banner */}
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-semibold shadow-2xs">
          <Calendar className="w-4 h-4 text-[#166534] shrink-0" />
          <span>{data.billingCycleLabel || `${t("billingCycleLabel")}: ${t("cycleFirstOfMonth")}`}</span>
        </div>

        {/* HERO BALANCE CARD */}
        <Card className="p-5 border-[#A7F3D0] bg-gradient-to-br from-[#0F5132] to-[#0A3D25] text-white shadow-md relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center justify-between text-xs text-[#A7F3D0] uppercase tracking-wider font-bold">
              <span>{balanceInfo.isDue ? "Current Outstanding Due" : balanceInfo.isAdvance ? "Advance Balance" : "Khata Settled"}</span>
              <span className="font-numeric">{data.cyclePeriod}</span>
            </div>

            <div className="mt-2 text-4xl font-black font-numeric tracking-tight text-white">
              {balanceInfo.isDue ? formatPaise(balanceInfo.balancePaise) : balanceInfo.isAdvance ? `-${formatPaise(Math.abs(balanceInfo.balancePaise))}` : "₹0"}
            </div>

            <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-[#E6F4EA]">
              <div>
                <span className="opacity-80">Plan: </span>
                <strong className="text-white">{data.planName}</strong>
              </div>
              <div className="font-numeric">
                Total Billed: {formatPaise(balanceInfo.totalChargesPaise)}
              </div>
            </div>
          </div>
        </Card>

        {/* DIRECT PAY & UPI CARD */}
        {balanceInfo.isDue && (
          <Card className="p-4 border-[#FEDF89] bg-gradient-to-br from-[#FFFAEB] to-[#FFFDF5] shadow-xs rounded-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <Badge variant="amber" size="sm" className="font-bold uppercase tracking-wider text-[10px]">
                  <ReceiptText className="w-3 h-3 mr-1 inline" />
                  {t("monthlyBillDueCardTitle")}
                </Badge>
                <div className="text-sm font-bold text-[#101828]">
                  Pay {data.messName} directly
                </div>
                {data.upiId && (
                  <div className="text-xs font-mono font-bold text-[#344054] bg-white px-2 py-1 rounded border border-[#FEDF89] inline-block">
                    {data.upiId}
                  </div>
                )}
              </div>

              {/* QR Code Action Button */}
              <button
                type="button"
                onClick={() => setIsQrModalOpen(true)}
                className="p-2.5 bg-white border border-[#FEDF89] rounded-xl hover:bg-[#FFFDF5] shadow-xs flex flex-col items-center gap-1 text-center group cursor-pointer"
              >
                <QrCode className="w-6 h-6 text-[#B45309] group-hover:scale-105 transition-transform" />
                <span className="text-[10px] font-bold text-[#B45309]">Show QR</span>
              </button>
            </div>

            {/* Exact Itemized Summary Grid */}
            <div className="mt-3 pt-3 border-t border-[#FEDF89]/60 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="bg-white/80 p-2 rounded-lg border border-[#FEDF89]/40">
                <span className="text-[10px] text-[#667085] block font-medium">{t("regularMealsLabel")}</span>
                <span className="font-bold font-numeric text-[#101828]">
                  {formatPaise(itemizedSummary.regularPaise)}
                </span>
              </div>
              <div className="bg-white/80 p-2 rounded-lg border border-[#FEDF89]/40">
                <span className="text-[10px] text-[#667085] block font-medium">{t("specialMealsLabel")}</span>
                <span className="font-bold font-numeric text-[#101828]">
                  {formatPaise(itemizedSummary.specialPaise)}
                </span>
              </div>
              <div className="bg-white/80 p-2 rounded-lg border border-[#FEDF89]/40">
                <span className="text-[10px] text-[#667085] block font-medium">{t("skipsDiscountLabel")}</span>
                <span className="font-bold font-numeric text-[#0F5132]">
                  -{formatPaise(itemizedSummary.skipsPaise)}
                </span>
              </div>
              <div className="bg-white/80 p-2 rounded-lg border border-[#FEDF89]/40">
                <span className="text-[10px] text-[#667085] block font-medium">{t("paidAmountLabel")}</span>
                <span className="font-bold font-numeric text-[#0F5132]">
                  -{formatPaise(itemizedSummary.paidPaise)}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-[#FEDF89]/60 flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyUpi}
                leftIcon={<Copy className="w-3.5 h-3.5" />}
                className="flex-1 text-xs font-bold border-[#FEDF89] text-[#B45309] hover:bg-[#FFFDF5]"
              >
                {copiedUpi ? "UPI Copied!" : "Copy UPI ID"}
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setNotifyAmount((balanceInfo.balancePaise / 100).toString());
                  setIsNotifyPaidOpen(true);
                }}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                className="flex-1 text-xs font-bold bg-[#0F5132] hover:bg-[#0B3D26] text-white"
              >
                Pay {formatPaise(balanceInfo.balancePaise)} / {t("iHavePaidButton")}
              </Button>
            </div>
          </Card>
        )}

        {/* TRANSACTION AUDIT FEED */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#101828] uppercase tracking-wider">
              Khata Passbook History
            </h2>
            <span className="text-xs text-[#667085] font-numeric">
              {filteredLedger.length} entries
            </span>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={`px-3 py-1.5 rounded-full border whitespace-nowrap shrink-0 transition-all ${
                filterType === "all"
                  ? "bg-[#0F5132] text-white border-[#0F5132]"
                  : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterType("charges")}
              className={`px-3 py-1.5 rounded-full border whitespace-nowrap shrink-0 transition-all ${
                filterType === "charges"
                  ? "bg-[#B45309] text-white border-[#B45309]"
                  : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              }`}
            >
              Meals &amp; Charges
            </button>
            <button
              type="button"
              onClick={() => setFilterType("payments")}
              className={`px-3 py-1.5 rounded-full border whitespace-nowrap shrink-0 transition-all ${
                filterType === "payments"
                  ? "bg-[#0F5132] text-white border-[#0F5132]"
                  : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              }`}
            >
              Payments
            </button>
            <button
              type="button"
              onClick={() => setFilterType("credits")}
              className={`px-3 py-1.5 rounded-full border whitespace-nowrap shrink-0 transition-all ${
                filterType === "credits"
                  ? "bg-[#1E40AF] text-white border-[#1E40AF]"
                  : "bg-white text-[#475467] border-[#D0D5DD] hover:bg-[#F2F4F7]"
              }`}
            >
              Skip Credits
            </button>
          </div>

          {/* Chronological Transaction Feed */}
          <div className="space-y-2">
            {filteredLedger.map((tx) => {
              const isCreditOrPayment =
                tx.type === "payment" || tx.type === "credit";
              const isChicken =
                tx.type === "charge" &&
                (tx.note?.toLowerCase().includes("chicken") ||
                  tx.note?.includes("चिकन") ||
                  tx.amountPaise === 12000);
              const isPaneer =
                tx.type === "charge" &&
                (tx.note?.toLowerCase().includes("paneer") ||
                  tx.note?.includes("पनीर") ||
                  tx.amountPaise === 10000);
              const isSpecial =
                isChicken ||
                isPaneer ||
                (tx.type === "charge" &&
                  (tx.note?.toLowerCase().includes("special") ||
                    tx.note?.includes("विशेष")));

              return (
                <Card
                  key={tx.id}
                  className="p-3.5 border-[#E4E7EC] bg-white shadow-xs hover:border-[#D0D5DD] transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          tx.type === "payment"
                            ? "bg-[#ECFDF3] text-[#0F5132]"
                            : tx.type === "credit"
                            ? "bg-[#EEF2F6] text-[#1E40AF]"
                            : "bg-[#FFFAEB] text-[#B45309]"
                        }`}
                      >
                        {tx.type === "payment" ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : tx.type === "credit" ? (
                          <Sparkles className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>

                      <div>
                        <div className="text-xs font-bold text-[#101828]">
                          {tx.note || `Transaction (${tx.type})`}
                        </div>
                        <div className="text-[11px] text-[#667085] mt-0.5 flex items-center gap-1.5">
                          <span className="font-numeric">{tx.date}</span>
                          {tx.method && (
                            <>
                              <span>•</span>
                              <span className="uppercase">{tx.method}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div
                        className={`font-black font-numeric text-sm ${
                          isCreditOrPayment ? "text-[#0F5132]" : "text-[#B45309]"
                        }`}
                      >
                        {isCreditOrPayment ? "-" : "+"}
                        {formatPaise(tx.amountPaise)}
                      </div>
                      <div className="flex items-center justify-end gap-1 mt-0.5">
                        {isChicken ? (
                          <Badge
                            variant="amber"
                            size="sm"
                            className="text-[9px] uppercase tracking-wider font-bold"
                          >
                            {t("chickenSpecial")}
                          </Badge>
                        ) : isPaneer ? (
                          <Badge
                            variant="emerald"
                            size="sm"
                            className="text-[9px] uppercase tracking-wider font-bold"
                          >
                            {t("paneerSpecial")}
                          </Badge>
                        ) : isSpecial ? (
                          <Badge
                            variant="amber"
                            size="sm"
                            className="text-[9px] uppercase tracking-wider font-bold"
                          >
                            {t("specialMealBadge")}
                          </Badge>
                        ) : null}
                        <Badge
                          variant={
                            tx.type === "payment"
                              ? "emerald"
                              : tx.type === "credit"
                              ? "blue"
                              : "neutral"
                          }
                          size="sm"
                          className="text-[9px] uppercase tracking-wider font-bold"
                        >
                          {tx.type}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* UPI QR CODE MODAL */}
        <BottomSheet
          isOpen={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          title="Scan UPI QR Code"
        >
          <div className="p-4 text-center space-y-4">
            <div className="text-xs text-[#475467]">
              Scan with any UPI app (Google Pay, PhonePe, Paytm) to pay <strong>{data.messName}</strong>
            </div>

            {/* QR Mock Standee */}
            <div className="w-56 h-56 mx-auto bg-white p-3 rounded-2xl border-2 border-[#0F5132] shadow-sm flex flex-col items-center justify-center overflow-hidden">
              {data.upiQrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={data.upiQrUrl}
                  alt="UPI QR Standee"
                  className="w-full h-full object-contain"
                />
              ) : (
                <svg className="w-44 h-44" viewBox="0 0 100 100" fill="#0F5132">
                  <rect x="0" y="0" width="30" height="30" fill="#0F5132" rx="4" />
                  <rect x="6" y="6" width="18" height="18" fill="white" rx="2" />
                  <rect x="10" y="10" width="10" height="10" fill="#0F5132" />

                  <rect x="70" y="0" width="30" height="30" fill="#0F5132" rx="4" />
                  <rect x="76" y="6" width="18" height="18" fill="white" rx="2" />
                  <rect x="80" y="10" width="10" height="10" fill="#0F5132" />

                  <rect x="0" y="70" width="30" height="30" fill="#0F5132" rx="4" />
                  <rect x="6" y="76" width="18" height="18" fill="white" rx="2" />
                  <rect x="10" y="80" width="10" height="10" fill="#0F5132" />

                  <circle cx="50" cy="50" r="12" fill="#B45309" />
                  <rect x="36" y="10" width="8" height="8" />
                  <rect x="56" y="10" width="8" height="8" />
                  <rect x="10" y="45" width="8" height="8" />
                  <rect x="75" y="45" width="8" height="8" />
                  <rect x="40" y="70" width="8" height="8" />
                  <rect x="65" y="75" width="8" height="8" />
                </svg>
              )}
            </div>

            <div className="font-mono text-xs font-bold text-[#101828] bg-[#F2F4F7] py-1.5 px-3 rounded-lg inline-block">
              {data.upiId}
            </div>

            <Button
              variant="secondary"
              className="w-full text-xs font-bold"
              onClick={() => setIsQrModalOpen(false)}
            >
              Close QR View
            </Button>
          </div>
        </BottomSheet>

        {/* NOTIFY OWNER PAYMENT MODAL */}
        <BottomSheet
          isOpen={isNotifyPaidOpen}
          onClose={() => setIsNotifyPaidOpen(false)}
          title="Notify Payment"
        >
          <form onSubmit={handleNotifyOwner} className="space-y-4">
            <div className="text-xs text-[#475467]">
              Submit your payment reference so {data.messName} can verify and update your passbook.
            </div>

            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">
                Amount Paid (₹)
              </label>
              <Input
                type="number"
                min="1"
                value={notifyAmount}
                onChange={(e) => setNotifyAmount(e.target.value)}
                required
                className="font-numeric font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">
                Payment Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["upi", "cash"] as PaymentMethod[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setNotifyMethod(mode)}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border uppercase tracking-wider transition-all ${
                      notifyMethod === mode
                        ? "bg-[#0F5132] text-white border-[#0F5132]"
                        : "bg-white text-[#344054] border-[#D0D5DD]"
                    }`}
                  >
                    {mode === "upi" ? "UPI (GPay / PhonePe)" : "Cash in Hand"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">
                UPI Reference No / Note (Optional)
              </label>
              <Input
                type="text"
                placeholder="e.g. 12-digit UTR or 'Handed ₹1000 cash to Suresh'"
                value={notifyRef}
                onChange={(e) => setNotifyRef(e.target.value)}
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsNotifyPaidOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold"
              >
                Send Confirmation
              </Button>
            </div>
          </form>
        </BottomSheet>
      </div>
    </AppShell>
  );
}
