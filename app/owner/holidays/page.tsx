"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveOwnerMess, OwnerAuthContext } from "@/lib/domain/authGuards";
import {
  CalendarOff,
  Plus,
  Trash2,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Sparkles,
  Info,
  MessageSquare,
  Share2,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { addMessHolidayAction } from "@/app/actions/ownerActions";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { getTodayIST, addDaysToDateStr } from "@/lib/domain/date";
import { cn } from "@/lib/utils";

interface HolidayItem {
  id: string;
  date: string; // YYYY-MM-DD
  slot: "ALL" | "LUNCH" | "DINNER";
  reason: string;
}

export default function OwnerHolidaysPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
          <div className="w-7 h-7 border-2 border-[#0F5132] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <OwnerHolidaysContent />
    </Suspense>
  );
}

function OwnerHolidaysContent() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const [authCtx, setAuthCtx] = useState<OwnerAuthContext | null>(null);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);

  const [todayIST, setTodayIST] = useState(() => getTodayIST());
  const [tomorrowIST, setTomorrowIST] = useState(() => addDaysToDateStr(getTodayIST(), 1));

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDate, setNewDate] = useState(() => getTodayIST());
  const [newSlot, setNewSlot] = useState<"ALL" | "LUNCH" | "DINNER">("ALL");
  const [newReason, setNewReason] = useState("");
  const [successAlert, setSuccessAlert] = useState("");
  const [lastHolidayNotice, setLastHolidayNotice] = useState<{
    date: string;
    slot: "ALL" | "LUNCH" | "DINNER";
    reason: string;
  } | null>(null);
  const [activeMessId, setActiveMessId] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const today = getTodayIST();
        setTodayIST(today);
        setNewDate(today);
        setTomorrowIST(addDaysToDateStr(today, 1));
      } catch {
        // fallback
      }
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then((ctx) => {
      if (!ctx) return;
      setAuthCtx(ctx);
      const resolvedId = ctx.activeMess.id;
      setActiveMessId(resolvedId);
      supabase
        .from("holidays")
        .select("id, date, reason, slot_id, meal_slots:slot_id(name)")
        .eq("mess_id", resolvedId)
        .order("date", { ascending: true })
        .then(({ data }) => {
          if (data && data.length > 0) {
            const mapped: HolidayItem[] = (data as any[]).map((h) => {
              let s: "ALL" | "LUNCH" | "DINNER" = "ALL";
              const slotName = h.meal_slots?.name?.toUpperCase();
              if (slotName === "LUNCH" || slotName === "DINNER") s = slotName;
              return {
                id: h.id,
                date: h.date,
                slot: s,
                reason: h.reason,
              };
            });
            setHolidays(mapped);
          } else {
            setHolidays([]);
          }
        });
    });
  }, [router]);

  const messName = authCtx?.activeMess?.name || "Our Mess";

  const getWhatsAppHolidayUrl = (item: {
    date: string;
    slot: "ALL" | "LUNCH" | "DINNER";
    reason: string;
  }) => {
    let slotText = "Full Day (All Slots)";
    if (item.slot === "LUNCH") slotText = "Lunch Slot";
    if (item.slot === "DINNER") slotText = "Dinner Slot";

    let text = "";
    if (language === "hi") {
      let slotHi = "पूरा दिन (सभी समय का भोजन)";
      if (item.slot === "LUNCH") slotHi = "केवल दोपहर का खाना";
      if (item.slot === "DINNER") slotHi = "केवल रात का खाना";
      text = `🚨 *मेस बंद रहने की आवश्यक सूचना: ${messName}*

📅 तारीख: *${item.date}*
🍛 भोजन का समय: *${slotHi}*
ℹ️ कारण: *${item.reason}*

प्रिय छात्र एवं भोजनालय सदस्यों,
कृपया ध्यान दें कि ${item.reason} के कारण हमारी मेस बंद रहेगी।

✅ इस छुट्टी का *कोई शुल्क नहीं (₹0)* लिया जाएगा। यह आपके मेसखाता में स्वतः दर्ज हो चुका है।

सहयोग के लिए धन्यवाद!
— ${messName} (मेसखाता)`;
    } else if (language === "mr") {
      let slotMr = "पूर्ण दिवस (सर्व जेवण)";
      if (item.slot === "LUNCH") slotMr = "फक्त दुपारचे जेवण";
      if (item.slot === "DINNER") slotMr = "फक्त रात्रीचे जेवण";
      text = `🚨 *मेस बंद असण्याबाबत महत्त्वाची सूचना: ${messName}*

📅 तारीख: *${item.date}*
🍛 जेवणाची वेळ: *${slotMr}*
ℹ️ कारण: *${item.reason}*

प्रिय विद्यार्थी आणि जेवणाऱ्या मित्रांनो,
कृपया नोंद घ्यावी की ${item.reason} मुळे आमची मेस बंद राहील.

✅ या सुट्टीचे *कोणतेही शुल्क आकारले जाणार नाही (₹0)*. तुमच्या मेसखात्यामध्ये हे आपोआप शून्य रुपये म्हणून नोंदवले आहे.

सहकार्याबद्दल धन्यवाद!
— ${messName} (मेसखाता)`;
    } else {
      text = `🚨 *MESS CLOSURE NOTICE: ${messName}*

📅 Date: *${item.date}*
🍛 Meal Slot: *${slotText}*
ℹ️ Reason: *${item.reason}*

Dear Students & Diners,
Please note that our mess kitchen will be *CLOSED* on this date due to: ${item.reason}.

✅ *Zero charges (₹0)* will be debited to your MessKhata account for this closure.

Thank you for your cooperation!
— ${messName} via MessKhata`;
    }

    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate || !newReason.trim()) return;

    const res = await addMessHolidayAction({
      messId: activeMessId,
      date: newDate,
      slotName: newSlot !== "ALL" ? newSlot : undefined,
      reason: newReason.trim(),
    });

    const newItem: HolidayItem = {
      id: `h-${Date.now()}`,
      date: newDate,
      slot: newSlot,
      reason: newReason.trim(),
    };

    setHolidays((prev) => [newItem, ...prev]);
    setIsAddModalOpen(false);
    setLastHolidayNotice({
      date: newDate,
      slot: newSlot,
      reason: newReason.trim(),
    });
    setNewReason("");
    setSuccessAlert(res.message || `Holiday added for ${newDate}. Auto-skip applied with ₹0 charge.`);
    setTimeout(() => setSuccessAlert(""), 8000);
  };

  const handleDeleteHoliday = async (id: string) => {
    setHolidays((prev) => prev.filter((h) => h.id !== id));
    try {
      const supabase = createClient();
      await supabase.from("holidays").delete().eq("id", id);
    } catch (err) {
      console.warn("Delete holiday notice:", err);
    }
  };

  const handleQuickAdd = (reason: string, slot: "ALL" | "LUNCH" | "DINNER" = "ALL") => {
    setNewReason(reason);
    setNewSlot(slot);
    setIsAddModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E7EC] px-4 py-3 sm:px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/owner/settings"
              className="p-1.5 rounded-lg border border-[#D0D5DD] hover:bg-[#F2F4F7] text-[#344054] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <MessKhataLogo size="sm" withBadge />
              <span className="text-xs font-bold text-[#101828] hidden sm:inline-block">
                {t("holidaysTitle")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAddModalOpen(true)}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              {t("declareHoliday")}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 pb-20 space-y-6">
        {successAlert && (
          <div className="p-4 rounded-xl bg-[#ECFDF3] border border-[#A7F3D0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#0F5132] shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-[#0F5132]">{successAlert}</span>
            </div>
            {lastHolidayNotice && (
              <a
                href={getWhatsAppHolidayUrl(lastHolidayNotice)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-lg text-xs font-bold transition-colors shadow-sm select-none shrink-0"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t("shareNoticeOnWhatsApp")}</span>
              </a>
            )}
          </div>
        )}

        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              {t("holidaysTitle")}
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
              Declare full-day or single-slot closures. On closed dates, students are charged ₹0 and kitchen prep is disabled.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            {t("declareHoliday")}
          </Button>
        </div>

        {/* Quick Presets Bar */}
        <Card className="p-4 bg-white border-[#E4E7EC] flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-[#475467]">Quick Holiday Presets:</span>
          <button
            type="button"
            onClick={() => {
              setNewDate(todayIST);
              handleQuickAdd("Emergency Closure (Kitchen Maintenance / Gas Shortage)", "ALL");
            }}
            className="px-2.5 py-1 rounded-md bg-[#FEF3F2] text-[#B42318] font-bold border border-[#FECDCA] hover:bg-[#FEE4E2] transition-colors flex items-center gap-1"
          >
            <span>🚨</span>
            <span>{t("sameDayHoliday")}</span>
          </button>
          <button
            type="button"
            onClick={() => handleQuickAdd("Diwali Festival Vacation (All Mess Closed)")}
            className="px-2.5 py-1 rounded-md bg-[#FEF3C7] text-[#B45309] font-medium border border-[#FDE68A] hover:bg-[#FDE68A] transition-colors"
          >
            Diwali Festival
          </button>
          <button
            type="button"
            onClick={() => handleQuickAdd("Holi / Dhuleti Holiday")}
            className="px-2.5 py-1 rounded-md bg-[#FEF3C7] text-[#B45309] font-medium border border-[#FDE68A] hover:bg-[#FDE68A] transition-colors"
          >
            Holi Vacation
          </button>
          <button
            type="button"
            onClick={() => handleQuickAdd("Weekly Kitchen Maintenance (Lunch Closed)", "LUNCH")}
            className="px-2.5 py-1 rounded-md bg-[#F2F4F7] text-[#344054] font-medium border border-[#E4E7EC] hover:bg-[#E4E7EC] transition-colors"
          >
            Kitchen Maintenance
          </button>
        </Card>

        {/* Holidays List */}
        <Card elevated className="overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#F2F4F7] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarOff className="w-4 h-4 text-[#B45309]" />
              <h3 className="text-sm font-bold text-[#101828]">
                Scheduled Closures ({holidays.length})
              </h3>
            </div>
            <span className="text-xs text-[#667085]">Auto-Applied To Ledger</span>
          </div>

          <div className="divide-y divide-[#F2F4F7]">
            {holidays.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#667085]">
                No scheduled holidays. Your mess is open on all configured schedule days.
              </div>
            ) : (
              holidays.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F9FAFB] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex flex-col items-center justify-center text-[#B45309] shrink-0 font-numeric leading-none">
                      <span className="text-[10px] font-bold uppercase">
                        {new Date(item.date).toLocaleDateString("en-IN", { month: "short" })}
                      </span>
                      <span className="text-sm font-black mt-0.5">
                        {new Date(item.date).getDate()}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#101828]">
                          {item.reason}
                        </h4>
                        <Badge
                          variant={item.slot === "ALL" ? "amber" : "neutral"}
                          size="sm"
                        >
                          {item.slot === "ALL"
                            ? "Full Day Off"
                            : `${item.slot} Slot Off`}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#475467] font-numeric mt-0.5">
                        Date: {item.date} • Zero charges debited to student accounts
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 self-end sm:self-center">
                    <a
                      href={getWhatsAppHolidayUrl(item)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 text-[#0F5132] hover:bg-[#ECFDF3] rounded-lg transition-colors inline-flex items-center gap-1 text-xs font-bold"
                      title={t("shareNoticeOnWhatsApp")}
                    >
                      <MessageSquare className="w-4 h-4 text-[#0F5132]" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteHoliday(item.id)}
                      className="p-2 text-[#667085] hover:text-[#B42318] hover:bg-[#FEF3F2] rounded-lg transition-colors"
                      title="Remove Holiday"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </main>

      {/* Add Holiday Modal */}
      <BottomSheet
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={t("declareHoliday")}
        description={
          language === "hi"
            ? "विद्यार्थियों को उनके ऐप में छुट्टी दिखाई देगी और ₹0 शुल्क लगेगा।"
            : language === "mr"
            ? "विद्यार्थ्यांना त्यांच्या ॲपमध्ये सुट्टी दिसेल आणि ₹० शुल्क आकारले जाईल."
            : "Students will see this closure in their app. No late meal skips or food cooked."
        }
      >
        <form onSubmit={handleAddHoliday} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#344054] block">
                {t("holidayDate")}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setNewDate(todayIST)}
                  className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-bold transition-colors border",
                    newDate === todayIST
                      ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
                      : "bg-[#F2F4F7] text-[#475467] border-[#D0D5DD] hover:bg-[#E4E7EC]"
                  )}
                >
                  {t("sameDayHoliday")}
                </button>
                <button
                  type="button"
                  onClick={() => setNewDate(tomorrowIST)}
                  className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-bold transition-colors border",
                    newDate === tomorrowIST
                      ? "bg-[#ECFDF3] text-[#0F5132] border-[#A7F3D0]"
                      : "bg-[#F2F4F7] text-[#475467] border-[#D0D5DD] hover:bg-[#E4E7EC]"
                  )}
                >
                  Tomorrow
                </button>
              </div>
            </div>
            <Input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              min={todayIST}
              required
            />
          </div>

          <Select
            label={t("holidaySlot")}
            value={newSlot}
            onChange={(e) => setNewSlot(e.target.value as any)}
            options={[
              {
                value: "ALL",
                label:
                  language === "hi"
                    ? "पूरा दिन (दोपहर और रात दोनों बंद)"
                    : language === "mr"
                    ? "पूर्ण दिवस (दुपार आणि रात्र दोन्ही बंद)"
                    : "Full Day (All Lunch & Dinner Slots Closed)",
              },
              {
                value: "LUNCH",
                label:
                  language === "hi"
                    ? "केवल दोपहर बंद (रात को खाना मिलेगा)"
                    : language === "mr"
                    ? "फक्त दुपार बंद (रात्री जेवण मिळेल)"
                    : "Lunch Only Closed (Dinner will be served)",
              },
              {
                value: "DINNER",
                label:
                  language === "hi"
                    ? "केवल रात बंद (दोपहर को खाना मिलेगा)"
                    : language === "mr"
                    ? "फक्त रात्र बंद (दुपारी जेवण मिळेल)"
                    : "Dinner Only Closed (Lunch will be served)",
              },
            ]}
          />

          <Input
            label={t("holidayReason")}
            placeholder={
              language === "hi"
                ? "उदा. दिवाली का त्योहार / रसोई की सफाई"
                : language === "mr"
                ? "उदा. दिवाळी सण / स्वयंपाकघर स्वच्छता"
                : "e.g. Diwali Festival / Sunday Kitchen Cleaning"
            }
            value={newReason}
            onChange={(e) => setNewReason(e.target.value)}
            required
            autoFocus
          />

          <div className="p-3 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#78350F] flex items-start gap-2">
            <Info className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <span>
              {language === "hi"
                ? "सभी पंजीकृत विद्यार्थियों के खाते से इस दिन स्वतः ₹0 काटे जाएंगे।"
                : language === "mr"
                ? "सर्व नोंदणीकृत विद्यार्थ्यांच्या खात्यातून या दिवशी आपोआप ₹० आकारले जातील."
                : "All registered student accounts will automatically have ₹0 debited on this date."}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setIsAddModalOpen(false)}
            >
              {language === "hi" ? "रद्द करें" : language === "mr" ? "रद्द करा" : "Cancel"}
            </Button>
            <Button type="submit" variant="primary" size="lg">
              {t("saveHoliday")}
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
