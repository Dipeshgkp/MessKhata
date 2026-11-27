"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Phone,
  Building2,
  SlidersHorizontal,
  Bell,
  LogOut,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  ExternalLink,
  Save,
  HelpCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  updateCustomerProfileAction,
  requestAccountDeletionAction,
  updateDefaultSpecialChoiceAction,
} from "@/app/actions/customerActions";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { createClient } from "@/lib/supabase/client";

interface JoinedMessItem {
  id: string;
  name: string;
  code: string;
  plan: string;
  isActive: boolean;
}

export default function CustomerAccountPage() {
  const router = useRouter();
  const { t } = useLanguage();

  // Profile Form State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [joinedMesses, setJoinedMesses] = useState<JoinedMessItem[]>([]);
  const [activeMessId, setActiveMessId] = useState("");
  const [activeMembershipId, setActiveMembershipId] = useState("");
  const [defaultSpecialChoice, setDefaultSpecialChoice] = useState<"paneer" | "chicken" | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setEmail(user.email || "");

      const { data: profile }: any = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", user.id)
        .maybeSingle();

      if (profile) {
        if (profile.full_name) setFullName(profile.full_name);
        if (profile.phone) setPhone(profile.phone);
      }

      // Load real memberships
      const { data: mems } = await supabase
        .from("memberships")
        .select("id, mess_id, status, default_special_choice, messes (id, name, join_code)")
        .eq("customer_id", user.id);

      if (mems && mems.length > 0) {
        const mapped: JoinedMessItem[] = mems.map((m: any) => ({
          id: m.mess_id,
          name: m.messes?.name || "My Mess",
          code: m.messes?.join_code || "MESS",
          plan: m.status === "approved" ? "Active Membership" : "Pending Approval",
          isActive: m.status === "approved",
        }));
        setJoinedMesses(mapped);
        if (mapped[0]) {
          setActiveMessId(mapped[0].id);
          setActiveMembershipId((mems as any[])[0].id);
          setDefaultSpecialChoice((mems as any[])[0].default_special_choice || null);
        }
      }
    });
  }, []);

  const handleUpdateDefaultChoice = async (choice: "paneer" | "chicken") => {
    if (!activeMembershipId) return;
    setDefaultSpecialChoice(choice);
    const res = await updateDefaultSpecialChoiceAction({
      membershipId: activeMembershipId,
      defaultChoice: choice,
    });
    if (res.success) {
      setSaveMessage(t("specialPreferenceSavedToast") || "Special meal preference updated!");
      setTimeout(() => setSaveMessage(""), 3500);
    }
  };

  // Notification Preferences
  const [notifyCutoff, setNotifyCutoff] = useState(true);
  const [notifyMenu, setNotifyMenu] = useState(true);
  const [notifyPayment, setNotifyPayment] = useState(true);

  // Status Alerts
  const [saveMessage, setSaveMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletionMessage, setDeletionMessage] = useState("");

  const handleConfirmAccountDeletion = async () => {
    setIsDeleteModalOpen(false);
    setIsDeleting(true);
    setDeletionMessage("");
    const res = await requestAccountDeletionAction();
    setIsDeleting(false);
    setDeletionMessage(res.message);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage("");

    const res = await updateCustomerProfileAction({
      fullName,
      phone: phone.replace(/\D/g, ""),
    });

    setIsSaving(false);
    if (res.success) {
      setSaveMessage("Profile updated successfully!");
      setTimeout(() => setSaveMessage(""), 3500);
    }
  };

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Sign out error:", e);
    }
    try {
      localStorage.removeItem("messkhata_offline_skip_queue");
      localStorage.removeItem("messkhata_active_owner_mess_id");
      localStorage.removeItem("messkhata_last_pending");
      localStorage.removeItem("messkhata_active_owner_mess_name");
      localStorage.removeItem("messkhata_active_owner_mess_code");
      localStorage.removeItem("messkhata_active_owner_user_name");
      localStorage.removeItem("messkhata_active_customer_mess_name");
      localStorage.removeItem("messkhata_active_customer_mess_code");
      localStorage.removeItem("messkhata_active_customer_user_name");
    } catch {}
    try {
      await fetch("/auth/signout", { method: "POST" });
    } catch {}
    window.location.href = "/login";
  };

  const activeMess = joinedMesses.find((m) => m.id === activeMessId) || joinedMesses[0];

  return (
    <AppShell
      role="customer"
      activeTab="account"
      messName={activeMess?.name}
      messCode={activeMess?.code}
      userName={fullName || email.split("@")[0] || "Student"}
    >
      <div className="space-y-5 max-w-xl mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#101828] tracking-tight">
              My Student Account
            </h1>
            <p className="text-xs text-[#475467] mt-0.5">
              Manage your personal profile, active mess, and notifications.
            </p>
          </div>
          <Badge variant="emerald" size="sm">
            Student Profile
          </Badge>
        </div>

        {saveMessage && (
          <Alert variant="success" onDismiss={() => setSaveMessage("")}>
            {saveMessage}
          </Alert>
        )}

        {/* Language Preference Card */}
        <Card elevated className="p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-2.5">
            <div>
              <h2 className="text-sm font-bold text-[#101828]">
                {t("languageSettingTitle")}
              </h2>
              <p className="text-[11px] text-[#667085]">
                {t("languageSettingSubtitle")}
              </p>
            </div>
          </div>
          <LanguageSwitcher variant="card" />
        </Card>

        {/* 1. Profile Editor */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] font-bold text-xs">
                {(fullName || email || "S").charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#101828]">Personal Details</h2>
                <p className="text-[11px] text-[#667085]">Used on daily kitchen slips</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <Input
              label="Contact Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            <Input
              label="Email Address"
              value={email}
              disabled
              hint="Email is linked to your OTP passwordless sign-in"
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSaving}
                leftIcon={<Save className="w-3.5 h-3.5" />}
                className="w-full sm:w-auto text-xs"
              >
                Save Profile Changes
              </Button>
            </div>
          </form>
        </Card>

        {/* 2. Active Mess Switcher */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0F5132]" />
              <h2 className="text-sm font-bold text-[#101828]">My Joined Messes</h2>
            </div>
            <Link href="/join">
              <Button variant="ghost" size="sm" className="text-xs text-[#0F5132]">
                + Join Another Mess
              </Button>
            </Link>
          </div>

          <div className="space-y-2">
            {joinedMesses.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#D0D5DD] text-center bg-[#F9FAFB] space-y-2">
                <p className="text-xs text-[#667085]">
                  You have not joined any mess yet. Ask your mess owner for their 6-character code or scan their standee QR.
                </p>
                <Link href="/join">
                  <Button variant="outline-emerald" size="sm" className="text-xs">
                    Join a Mess
                  </Button>
                </Link>
              </div>
            ) : (
              joinedMesses.map((mess) => {
                const isCurrent = mess.id === activeMessId;
                return (
                  <div
                    key={mess.id}
                    onClick={() => setActiveMessId(mess.id)}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs cursor-pointer transition-all ${
                      isCurrent
                        ? "bg-[#ECFDF3] border-[#0F5132] ring-1 ring-[#0F5132]"
                        : "bg-white border-[#E4E7EC] hover:bg-[#F9FAFB]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#101828]">{mess.name}</span>
                        <span className="font-numeric font-semibold text-[10px] text-[#0F5132] bg-white px-1.5 py-0.5 rounded border border-[#A7F3D0]">
                          {mess.code}
                        </span>
                      </div>
                      <p className="text-[#667085] text-[11px] mt-0.5">{mess.plan}</p>
                    </div>
                    {isCurrent && (
                      <Badge variant="emerald" size="sm" dot>
                        Active Mess
                      </Badge>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Card>


        {/* 3. Default Special Meal Preference */}
        <Card elevated className="p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#F2F4F7] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <div>
                <h2 className="text-sm font-bold text-[#101828]">
                  {t("defaultSpecialChoiceLabel") || "Special Meal Preference"}
                </h2>
                <p className="text-[11px] text-[#667085]">
                  Automatically assigned when both specials are offered on the daily menu.
                </p>
              </div>
            </div>
            {defaultSpecialChoice && (
              <Badge variant={defaultSpecialChoice === "paneer" ? "emerald" : "amber"} size="sm">
                {defaultSpecialChoice === "paneer" ? (t("paneerSpecial") || "Paneer Special") : (t("chickenSpecial") || "Chicken Special")}
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleUpdateDefaultChoice("paneer")}
              className={cn(
                "p-3.5 rounded-xl border-2 text-left transition-all touch-target select-none flex items-center justify-between",
                defaultSpecialChoice === "paneer"
                  ? "bg-[#ECFDF3] border-[#0F5132] shadow-xs ring-1 ring-[#0F5132]"
                  : "bg-white border-[#E4E7EC] hover:bg-[#F9FAFB]"
              )}
            >
              <div>
                <span className="text-xs font-black text-[#0F5132] block">
                  {t("paneerSpecial") || "Paneer Special"}
                </span>
                <span className="text-[10px] text-slate-500">100% Vegetarian</span>
              </div>
              {defaultSpecialChoice === "paneer" && (
                <CheckCircle2 className="w-4 h-4 text-[#0F5132]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleUpdateDefaultChoice("chicken")}
              className={cn(
                "p-3.5 rounded-xl border-2 text-left transition-all touch-target select-none flex items-center justify-between",
                defaultSpecialChoice === "chicken"
                  ? "bg-amber-50 border-amber-600 shadow-xs ring-1 ring-amber-600"
                  : "bg-white border-[#E4E7EC] hover:bg-[#F9FAFB]"
              )}
            >
              <div>
                <span className="text-xs font-black text-amber-900 block">
                  {t("chickenSpecial") || "Chicken Special"}
                </span>
                <span className="text-[10px] text-slate-500">Fresh Non-Veg</span>
              </div>
              {defaultSpecialChoice === "chicken" && (
                <CheckCircle2 className="w-4 h-4 text-amber-700" />
              )}
            </button>
          </div>
        </Card>

        {/* 4. Notification Preferences */}
        <Card elevated className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#F2F4F7] pb-3">
            <Bell className="w-4 h-4 text-[#0F5132]" />
            <h2 className="text-sm font-bold text-[#101828]">Notification Alerts</h2>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-2 rounded-lg hover:bg-[#F9FAFB] cursor-pointer">
              <div>
                <span className="font-bold text-[#101828] block">Daily Cutoff Reminders</span>
                <span className="text-[#667085] text-[11px]">45 minutes before morning/dinner lock</span>
              </div>
              <input
                type="checkbox"
                checked={notifyCutoff}
                onChange={(e) => setNotifyCutoff(e.target.checked)}
                className="w-4 h-4 accent-[#0F5132] rounded"
              />
            </label>

            <label className="flex items-center justify-between p-2 rounded-lg hover:bg-[#F9FAFB] cursor-pointer">
              <div>
                <span className="font-bold text-[#101828] block">Special Feast Announcements</span>
                <span className="text-[#667085] text-[11px]">When owner publishes weekly special meals</span>
              </div>
              <input
                type="checkbox"
                checked={notifyMenu}
                onChange={(e) => setNotifyMenu(e.target.checked)}
                className="w-4 h-4 accent-[#0F5132] rounded"
              />
            </label>

            <label className="flex items-center justify-between p-2 rounded-lg hover:bg-[#F9FAFB] cursor-pointer">
              <div>
                <span className="font-bold text-[#101828] block">Payment Acknowledged Alerts</span>
                <span className="text-[#667085] text-[11px]">Instant receipt when owner records UPI payment</span>
              </div>
              <input
                type="checkbox"
                checked={notifyPayment}
                onChange={(e) => setNotifyPayment(e.target.checked)}
                className="w-4 h-4 accent-[#0F5132] rounded"
              />
            </label>
          </div>
        </Card>

        {/* 5. Data Privacy & Account Deletion (DPDP Act Compliance) */}
        <Card className="p-4 bg-white border-[#FECDCA] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-[#B42318] block">
                Data Privacy &amp; Account Deletion
              </span>
              <p className="text-[11px] text-[#667085] mt-1 leading-relaxed">
                In compliance with India&apos;s Digital Personal Data Protection (DPDP) Act, you have the right to request erasure of your profile and data. Any outstanding dues must be settled with the mess owner before deletion.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={isDeleting}
              onClick={() => setIsDeleteModalOpen(true)}
              className="text-xs font-bold text-[#B42318] border-[#FECDCA] hover:bg-[#FEE4E2] shrink-0 self-start sm:self-auto"
            >
              {isDeleting ? "Checking..." : "Request Deletion"}
            </Button>
          </div>

          {deletionMessage && (
            <p className="text-xs font-semibold text-[#B42318] bg-[#FEF3F2] p-2.5 rounded-lg border border-[#FECDCA]">
              {deletionMessage}
            </p>
          )}
        </Card>

        {/* Confirmation Modal */}
        <BottomSheet
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Confirm Account Deletion"
          description="Under India's DPDP Act, your profile and personal data will be scheduled for permanent erasure once any outstanding dues are verified to be settled."
        >
          <div className="space-y-4 pt-2">
            <div className="p-3 bg-[#FEF3F2] border border-[#FECDCA] rounded-xl text-xs text-[#B42318]">
              <strong>Important:</strong> If you currently owe dues to any mess, account erasure cannot proceed until dues are settled with the mess manager.
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setIsDeleteModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleConfirmAccountDeletion}
              >
                Confirm Deletion Request
              </Button>
            </div>
          </div>
        </BottomSheet>

        {/* 6. Help & Support */}
        <Card className="p-4 bg-white border-[#E4E7EC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] shrink-0">
              <HelpCircle className="w-4 h-4 text-[#0F5132]" />
            </div>
            <div>
              <span className="text-xs font-bold text-[#101828] block">Need help with your passbook?</span>
              <span className="text-[11px] text-[#667085]">Contact support desk or grievance officer</span>
            </div>
          </div>
          <Link href="/support">
            <Button variant="secondary" size="sm" className="text-xs font-bold text-[#0F5132] border-[#A7F3D0]">
              Help &amp; Support
            </Button>
          </Link>
        </Card>

        {/* 7. Sign Out Button */}
        <div className="pt-2 pb-6">
          <Button
            variant="ghost"
            size="lg"
            onClick={handleSignOut}
            leftIcon={<LogOut className="w-4 h-4 text-[#B42318]" />}
            className="w-full text-xs font-bold text-[#B42318] hover:bg-[#FEF3F2] border border-[#FECDCA]"
          >
            Sign Out of MessKhata
          </Button>

          <p className="text-center text-[11px] text-[#98A2B3] mt-3 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F5132]" />
            Secure, private account sign-in
          </p>
        </div>
      </div>
    </AppShell>
  );
}
