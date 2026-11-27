"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { resolveOwnerMess, OwnerAuthContext } from "@/lib/domain/authGuards";
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  Clock,
  Phone,
  ArrowRight,
  Sparkles,
  SlidersHorizontal,
  ChevronRight,
  MessageSquare,
  AlertCircle,
  Building2,
  Download,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Select } from "@/components/ui/Select";
import { formatPaise } from "@/lib/domain/currency";
import { approveMembershipAction, rejectMembershipAction } from "@/app/actions/ownerActions";
import { getActiveOwnerMessId } from "@/lib/domain/ownerHelper";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";

type MemberTab = "pending" | "active" | "paused" | "former";

interface MemberRecord {
  id: string;
  name: string;
  phone: string;
  status: MemberTab;
  planName: string;
  planId: string;
  defaultLunchPortion: "HALF" | "FULL" | "NONE";
  defaultDinnerPortion: "HALF" | "FULL" | "NONE";
  note?: string;
  balancePaise: number; // positive = advance, negative = dues
  joinedAt: string;
  pauseDates?: string;
}

export default function OwnerMembersPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [ownerCtx, setOwnerCtx] = useState<OwnerAuthContext | null>(null);
  const [activeTab, setActiveTab] = useState<MemberTab>("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [successAlert, setSuccessAlert] = useState("");

  const fetchMembers = React.useCallback(async (activeMessId: string) => {
    const supabase = createClient();
    const { data } = await supabase
      .from("memberships")
      .select("id, status, plan_id, default_portions, join_note, joined_at, plans(name), profiles:customer_id(full_name, phone)")
      .eq("mess_id", activeMessId);

    if (data && data.length > 0) {
      const liveMembers: MemberRecord[] = (data as any[]).map((m) => {
        const def = m.default_portions || {};
        const hasPrefs = Object.keys(def).length > 0;
        const lunchPortion = def.lunch || (hasPrefs ? "NONE" : "FULL");
        const dinnerPortion = def.dinner || (hasPrefs ? "NONE" : "FULL");

        return {
          id: m.id,
          name: m.profiles?.full_name || "Student Member",
          phone: m.profiles?.phone || "",
          status: m.status === "approved" ? "active" : m.status || "pending",
          planName: m.plans?.name || "Pay As You Eat (Per Meal)",
          planId: m.plan_id || "ppm",
          defaultLunchPortion: lunchPortion as any,
          defaultDinnerPortion: dinnerPortion as any,
          note: m.join_note || undefined,
          balancePaise: 0,
          joinedAt: new Date((m as any).joined_at || (m as any).created_at || Date.now()).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
        };
      });
      setMembers(liveMembers);
      const pendingCount = liveMembers.filter((m) => m.status === "pending").length;
      if (pendingCount === 0) {
        setActiveTab((prev) => (prev === "pending" ? "active" : prev));
      }
    } else {
      setMembers([]);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    resolveOwnerMess(supabase, router).then((ctx) => {
      if (!ctx) return;
      setOwnerCtx(ctx);
      fetchMembers(ctx.activeMess.id);
    });
  }, [router, fetchMembers]);

  // Realtime subscription for memberships
  useEffect(() => {
    if (!ownerCtx?.activeMess.id) return;
    const activeMessId = ownerCtx.activeMess.id;
    const supabase = createClient();

    const channelName = `realtime-members-${activeMessId}-${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "memberships",
          filter: `mess_id=eq.${activeMessId}`,
        },
        () => {
          fetchMembers(activeMessId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [ownerCtx?.activeMess.id, fetchMembers]);

  // Edit & Approve Drawer State
  const [editMember, setEditMember] = useState<MemberRecord | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [adjustedPlan, setAdjustedPlan] = useState("ppm");
  const [adjustedLunch, setAdjustedLunch] = useState<"HALF" | "FULL">("FULL");
  const [adjustedDinner, setAdjustedDinner] = useState<"HALF" | "FULL">("FULL");

  // Reject Modal State
  const [rejectMember, setRejectMember] = useState<MemberRecord | null>(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // Quick Approve action
  const handleApprove = async (memberId: string) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, status: "active" } : m))
    );
    const target = members.find((m) => m.id === memberId);
    setSuccessAlert(
      `Approved ${target?.name}! 14-day expected meals generated & in-app notification sent.`
    );
    setTimeout(() => setSuccessAlert(""), 4500);

    // Persist to Supabase and trigger rolling 14-day schedule
    await approveMembershipAction({
      membershipId: memberId,
    });
  };

  // Open Edit & Approve Drawer
  const handleOpenEditApprove = (member: MemberRecord) => {
    setEditMember(member);
    setAdjustedPlan(member.planId);
    setAdjustedLunch(member.defaultLunchPortion === "NONE" ? "FULL" : member.defaultLunchPortion);
    setAdjustedDinner(member.defaultDinnerPortion === "NONE" ? "FULL" : member.defaultDinnerPortion);
    setIsEditModalOpen(true);
  };

  const handleSaveEditApprove = async () => {
    if (!editMember) return;
    setMembers((prev) =>
      prev.map((m) =>
        m.id === editMember.id
          ? {
              ...m,
              status: "active",
              planId: adjustedPlan,
              planName:
                adjustedPlan === "ppm"
                  ? "Pay As You Eat (Per Meal)"
                  : "Monthly Flat Package (₹2,800)",
              defaultLunchPortion: adjustedLunch,
              defaultDinnerPortion: adjustedDinner,
            }
          : m
      )
    );
    setIsEditModalOpen(false);
    setSuccessAlert(
      `Adjusted and approved ${editMember.name}! 14-day rolling window active.`
    );
    setTimeout(() => setSuccessAlert(""), 4500);

    // Persist to Supabase
    await approveMembershipAction({
      membershipId: editMember.id,
      customPlanId: adjustedPlan === "ppm" ? undefined : undefined,
      defaultPortions: {
        lunch: adjustedLunch,
        dinner: adjustedDinner,
      },
    });
  };

  // Open Reject Dialog
  const handleOpenReject = (member: MemberRecord) => {
    setRejectMember(member);
    setRejectReason("Mess capacity is currently full for this slot.");
    setIsRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectMember) return;
    const targetMember = rejectMember;
    const reason = rejectReason;
    setMembers((prev) => prev.filter((m) => m.id !== targetMember.id));
    setIsRejectModalOpen(false);
    setSuccessAlert(`Application from ${targetMember.name} has been rejected.`);
    setTimeout(() => setSuccessAlert(""), 3500);

    // Persist to Supabase memberships table
    await rejectMembershipAction({
      membershipId: targetMember.id,
      rejectReason: reason,
    });
  };

  // Filtered members list
  const filteredMembers = members.filter((m) => {
    const matchesTab = m.status === activeTab;
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !query ||
      m.name.toLowerCase().includes(query) ||
      m.phone.replace(/\D/g, "").includes(query);
    return matchesTab && matchesQuery;
  });

  const counts = {
    pending: members.filter((m) => m.status === "pending").length,
    active: members.filter((m) => m.status === "active").length,
    paused: members.filter((m) => m.status === "paused").length,
    former: members.filter((m) => m.status === "former").length,
  };

  const handleExportMembersCsv = () => {
    const headers = ["Name", "Phone", "Status", "Plan", "Lunch Portion", "Dinner Portion", "Balance (INR)", "Note", "Joined At"];
    const escapeCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = members.map((m) => [
      m.name,
      m.phone,
      m.status,
      m.planName,
      m.defaultLunchPortion,
      m.defaultDinnerPortion,
      (m.balancePaise / 100).toFixed(2),
      m.note || "",
      m.joinedAt,
    ]);

    const csvContent = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `MessKhata_Members_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AppShell
      role="owner"
      activeTab="members"
      messName={ownerCtx?.activeMess.name}
      messCode={ownerCtx?.activeMess.joinCode}
      userName={ownerCtx?.profile.fullName}
    >
      <div className="space-y-5 pb-16">
        {successAlert && (
          <Alert variant="success" onDismiss={() => setSuccessAlert("")}>
            {successAlert}
          </Alert>
        )}

        {/* Page Title & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-[#101828] tracking-tight">
              {t("membersTitle")}
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
              Review join requests, manage active meal diets, and view member khata passbooks.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportMembersCsv}
            leftIcon={<Download className="w-4 h-4 text-[#0F5132]" />}
            className="self-start sm:self-auto border-[#D0D5DD] text-[#344054] font-bold hover:bg-[#F2F4F7] whitespace-nowrap shrink-0"
          >
            Export Members CSV
          </Button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Input
            placeholder="Search member by name or mobile number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-[#667085]" />}
          />
        </div>

        {/* Segmented Tabs with Live Counts */}
        <div className="grid grid-cols-4 p-1 bg-[#EAECF0] rounded-xl border border-[#D0D5DD]/80 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={cn(
              "py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 touch-target",
              activeTab === "pending"
                ? "bg-white text-[#B45309] shadow-xs"
                : "text-[#475467] hover:text-[#101828]"
            )}
          >
            <span className="truncate">{t("pendingRequestsTab")}</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-numeric shrink-0",
                activeTab === "pending"
                  ? "bg-[#FEF3C7] text-[#B45309]"
                  : "bg-[#D0D5DD] text-[#344054]"
              )}
            >
              {counts.pending}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("active")}
            className={cn(
              "py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 touch-target",
              activeTab === "active"
                ? "bg-white text-[#0F5132] shadow-xs"
                : "text-[#475467] hover:text-[#101828]"
            )}
          >
            <span className="truncate">{t("activeMembersTab")}</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-numeric shrink-0",
                activeTab === "active"
                  ? "bg-[#ECFDF3] text-[#0F5132]"
                  : "bg-[#D0D5DD] text-[#344054]"
              )}
            >
              {counts.active}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("paused")}
            className={cn(
              "py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 touch-target",
              activeTab === "paused"
                ? "bg-white text-[#175CD3] shadow-xs"
                : "text-[#475467] hover:text-[#101828]"
            )}
          >
            <span className="truncate">{t("pausedMembersTab")}</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-numeric shrink-0",
                activeTab === "paused"
                  ? "bg-[#EFF8FF] text-[#175CD3]"
                  : "bg-[#D0D5DD] text-[#344054]"
              )}
            >
              {counts.paused}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("former")}
            className={cn(
              "py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 touch-target",
              activeTab === "former"
                ? "bg-white text-[#344054] shadow-xs"
                : "text-[#667085] hover:text-[#101828]"
            )}
          >
            <span className="truncate">Former</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-numeric bg-[#D0D5DD] text-[#344054] shrink-0">
              {counts.former}
            </span>
          </button>
        </div>

        {/* Member Cards Grid */}
        <div className="space-y-3.5">
          {filteredMembers.length === 0 ? (
            <Card className="p-10 text-center text-xs text-[#667085] space-y-2">
              <Users className="w-8 h-8 text-[#98A2B3] mx-auto" />
              <p className="font-bold text-sm text-[#101828]">No members found</p>
              <p>There are no members in the {activeTab} tab matching your search.</p>
            </Card>
          ) : (
            filteredMembers.map((member) => (
              <Card
                key={member.id}
                elevated
                className="p-4 sm:p-5 hover:border-[#0F5132]/40 transition-colors text-left"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/owner/members/${member.id}`}
                        className="font-bold text-base text-[#101828] hover:text-[#0F5132] hover:underline"
                      >
                        {member.name}
                      </Link>
                      <Badge
                        variant={
                          member.status === "active"
                            ? "emerald"
                            : member.status === "pending"
                            ? "amber"
                            : member.status === "paused"
                            ? "blue"
                            : "neutral"
                        }
                        size="sm"
                      >
                        {member.status.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475467]">
                      <span className="font-numeric font-semibold text-[#101828] flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[#0F5132]" />
                        {member.phone}
                      </span>
                      <span>•</span>
                      <span className="font-medium">{member.planName}</span>
                    </div>

                    {member.note && (
                      <p className="text-xs text-[#667085] bg-[#F9FAFB] px-2.5 py-1 rounded-md border border-[#E4E7EC] w-fit mt-1">
                        Note: {member.note}
                      </p>
                    )}

                    {member.pauseDates && (
                      <p className="text-xs text-[#175CD3] font-semibold flex items-center gap-1 mt-1">
                        <Clock className="w-3.5 h-3.5" />
                        Paused: {member.pauseDates}
                      </p>
                    )}
                  </div>

                  {/* Right side: Portions & Balance */}
                  <div className="sm:text-right space-y-1">
                    <div className="text-xs text-[#475467]">
                      Portions:{" "}
                      <span className="font-bold text-[#101828]">
                        {member.defaultLunchPortion !== "NONE" ? `Lunch (${member.defaultLunchPortion})` : "Lunch (Excluded)"}
                        {" • "}
                        {member.defaultDinnerPortion !== "NONE" ? `Dinner (${member.defaultDinnerPortion})` : "Dinner (Excluded)"}
                      </span>
                    </div>

                    {member.status === "active" && (
                      <div>
                        {member.balancePaise >= 0 ? (
                          <Badge variant="emerald" size="sm" className="font-numeric">
                            {formatPaise(member.balancePaise)} Advance
                          </Badge>
                        ) : (
                          <Badge variant="danger" size="sm" className="font-numeric">
                            {formatPaise(member.balancePaise)} Due
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions Row */}
                <div className="mt-4 pt-3.5 border-t border-[#F2F4F7] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/${member.phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0F5132] hover:underline"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  {/* Actions for PENDING members */}
                  {member.status === "pending" && (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleOpenReject(member)}
                        className="text-[#B42318] hover:bg-[#FEF3F2] border-[#FECDCA]"
                      >
                        {t("reject")}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleOpenEditApprove(member)}
                        leftIcon={<Edit2 className="w-3.5 h-3.5 text-[#0F5132]" />}
                      >
                        Edit &amp; Approve
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApprove(member.id)}
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        {t("approve")}
                      </Button>
                    </div>
                  )}

                  {/* Actions for ACTIVE / PAUSED members */}
                  {member.status !== "pending" && (
                    <Link href={`/owner/members/${member.id}`}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs font-bold text-[#0F5132]"
                        rightIcon={<ChevronRight className="w-4 h-4" />}
                      >
                        View Passbook &amp; History
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>

      {/* Edit & Approve Drawer (BottomSheet on Mobile) */}
      <BottomSheet
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Adjust & Approve: ${editMember?.name}`}
        description="Verify or adjust the student's chosen billing plan and default portion size before approving."
      >
        <div className="space-y-4">
          <Select
            label="Billing Plan"
            value={adjustedPlan}
            onChange={(e) => setAdjustedPlan(e.target.value)}
            options={[
              { value: "ppm", label: "Pay As You Eat (Per Meal Billed)" },
              { value: "monthly", label: "Monthly Flat Package (₹2,800 / month)" },
            ]}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Default Lunch Portion"
              value={adjustedLunch}
              onChange={(e) => setAdjustedLunch(e.target.value as any)}
              options={[
                { value: "FULL", label: "Full Diet (₹80)" },
                { value: "HALF", label: "Half Diet (₹60)" },
              ]}
            />
            <Select
              label="Default Dinner Portion"
              value={adjustedDinner}
              onChange={(e) => setAdjustedDinner(e.target.value as any)}
              options={[
                { value: "FULL", label: "Full Diet (₹80)" },
                { value: "HALF", label: "Half Diet (₹60)" },
              ]}
            />
          </div>

          <div className="p-3 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl text-xs text-[#0F5132]">
            Approving will immediately create expected meal entries for the next 14 days and notify the student.
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setIsEditModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleSaveEditApprove}
            >
              Save &amp; Approve
            </Button>
          </div>
        </div>
      </BottomSheet>

      {/* Reject Modal */}
      <BottomSheet
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Membership Request?"
        description={`Provide an optional reason for rejecting ${rejectMember?.name}.`}
      >
        <div className="space-y-4">
          <Input
            label="Rejection Reason (Visible to Student)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Mess at full capacity"
          />

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setIsRejectModalOpen(false)}
            >
              Keep Pending
            </Button>
            <Button
              variant="danger"
              size="lg"
              onClick={handleConfirmReject}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </BottomSheet>
      </div>
    </AppShell>
  );
}
