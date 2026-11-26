"use client";

import React, { useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Smartphone,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  CalendarDays,
  Plus,
  Trash2,
  Clock,
  ArrowLeft,
  UtensilsCrossed,
  IndianRupee,
  ReceiptText,
  Users,
  ChefHat,
  Search,
} from "lucide-react";
import { MessKhataLogo, MessKhataMark } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/Card";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, MealCardSkeleton, StatCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { LiveMealCard } from "@/components/preview/LiveMealCard";
import { AppShell } from "@/components/layout/AppShell";
import { formatPaise } from "@/lib/domain/currency";
import { getMealCutoffStatus } from "@/lib/domain/cutoff";
import { cn } from "@/lib/utils";

export default function DesignShowcasePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [buttonLoading, setButtonLoading] = useState(false);
  const [demoInputVal, setDemoInputVal] = useState("ANNAP1");
  const [activeAppShellTab, setActiveAppShellTab] = useState("today");

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased">
      {/* Top Controls Bar */}
      <div className="sticky top-0 z-50 bg-white border-b border-[#E4E7EC] px-4 py-3 shadow-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-1.5 rounded-lg border border-[#D0D5DD] hover:bg-[#F2F4F7] text-[#344054] transition-colors"
              title="Back to Landing Page"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <MessKhataLogo size="sm" withBadge />
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
                Design System v1.0
              </span>
            </div>
          </div>

          {/* Viewport Switcher (375px mobile vs 1280px desktop) */}
          <div className="flex items-center gap-1.5 p-1 bg-[#F2F4F7] rounded-lg border border-[#E4E7EC]">
            <button
              onClick={() => setViewport("mobile")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                viewport === "mobile"
                  ? "bg-white text-[#0F5132] shadow-xs"
                  : "text-[#667085] hover:text-[#101828]"
              )}
            >
              <Smartphone className="w-4 h-4" />
              <span>Mobile (375px)</span>
            </button>
            <button
              onClick={() => setViewport("desktop")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                viewport === "desktop"
                  ? "bg-white text-[#0F5132] shadow-xs"
                  : "text-[#667085] hover:text-[#101828]"
              )}
            >
              <Monitor className="w-4 h-4" />
              <span>Desktop (1280px)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Showcase Canvas */}
      <main className="flex-1 py-8 px-4 sm:px-6">
        <div
          className={cn(
            "mx-auto transition-all duration-300",
            viewport === "mobile"
              ? "max-w-[375px] bg-white border-[8px] border-[#101828] rounded-[36px] shadow-2xl overflow-hidden p-4 min-h-[812px]"
              : "max-w-6xl space-y-12"
          )}
        >
          {viewport === "mobile" && (
            <div className="w-full flex items-center justify-between pb-3 mb-3 border-b border-[#E4E7EC] text-xs text-[#667085]">
              <span className="font-semibold text-[#101828]">375px Canvas Preview</span>
              <span className="font-numeric">Asia/Kolkata</span>
            </div>
          )}

          {/* 1. BRAND IDENTITY & LOGO */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828] flex items-center gap-2">
                <span>1. Brand Identity &amp; Logo System</span>
              </h2>
              <p className="text-xs text-[#667085]">
                Geometric 3-tier stainless-steel tiffin dabba mark with Plus Jakarta Sans Bold wordmark in Deep Emerald (#0F5132) and Warm Amber (#B45309).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-4 flex flex-col items-center justify-center gap-2 text-center">
                <MessKhataLogo size="lg" withBadge />
                <span className="text-xs text-[#667085] font-medium mt-1">
                  Full Logo with Rounded Badge
                </span>
              </Card>

              <Card className="p-4 flex flex-col items-center justify-center gap-2 text-center">
                <MessKhataLogo size="lg" withBadge={false} />
                <span className="text-xs text-[#667085] font-medium mt-1">
                  Full Logo (Transparent)
                </span>
              </Card>

              <Card className="p-4 flex flex-col items-center justify-center gap-2 text-center">
                <div className="flex items-center gap-3">
                  <MessKhataMark size={48} withBadge />
                  <MessKhataMark size={36} withBadge />
                  <MessKhataMark size={24} />
                </div>
                <span className="text-xs text-[#667085] font-medium mt-1">
                  Standalone Marks / PWA Favicon
                </span>
              </Card>
            </div>
          </section>

          {/* 2. BUTTON PRIMITIVES */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                2. Button Primitives (8px Radius, 48px Mobile Touch Target)
              </h2>
              <p className="text-xs text-[#667085]">
                Strict token styling with loading states and Lucide React icons. Zero emojis.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" size="md">
                Primary Emerald
              </Button>
              <Button variant="secondary" size="md">
                Secondary Outline
              </Button>
              <Button variant="amber" size="md">
                Warm Amber
              </Button>
              <Button variant="danger" size="md" leftIcon={<Trash2 className="w-4 h-4" />}>
                Danger Red
              </Button>
              <Button variant="outline-emerald" size="md">
                Emerald Outline
              </Button>
              <Button variant="ghost" size="md">
                Ghost Action
              </Button>
              <Button
                variant="primary"
                size="md"
                isLoading={buttonLoading}
                onClick={() => {
                  setButtonLoading(true);
                  setTimeout(() => setButtonLoading(false), 1200);
                }}
              >
                {buttonLoading ? "Saving..." : "Click to Test Loader"}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="primary" size="sm">
                Small (36px)
              </Button>
              <Button variant="primary" size="md">
                Medium (44px)
              </Button>
              <Button variant="primary" size="lg" leftIcon={<Plus className="w-4 h-4" />}>
                Large Touch Target (48px)
              </Button>
            </div>
          </section>

          {/* 3. INPUTS & SELECTS */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                3. Input &amp; Select Primitives (8px Radius)
              </h2>
              <p className="text-xs text-[#667085]">
                With mono formatting for mess codes/paise, leading/trailing icons, and validation error states.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Mess 6-Char Code"
                value={demoInputVal}
                onChange={(e) => setDemoInputVal(e.target.value.toUpperCase())}
                isMono
                maxLength={6}
                hint="Used by students to join"
              />

              <Input
                label="Meal Rate (Paise to INR)"
                placeholder="80.00"
                leftIcon={<span className="font-numeric font-bold text-xs">₹</span>}
                isMono
                hint="Stored as integer paise (8000)"
              />

              <Input
                label="Phone Number"
                placeholder="98765 43210"
                error="Invalid 10-digit Indian mobile number"
              />

              <Select
                label="Meal Slot Type"
                options={[
                  { value: "LUNCH", label: "Lunch (12:30 PM - 2:30 PM)" },
                  { value: "DINNER", label: "Dinner (7:30 PM - 9:30 PM)" },
                  { value: "MORNING", label: "Morning Breakfast (8:00 AM)" },
                ]}
              />

              <Select
                label="Billing Cycle"
                options={[
                  { value: "MONTHLY_CONSUMED", label: "Monthly Consumed (Pay per plate)" },
                  { value: "MONTHLY_FIXED", label: "Monthly Fixed Plan (With skip refund)" },
                  { value: "WEEKLY", label: "Weekly Advance" },
                ]}
              />
            </div>
          </section>

          {/* 4. BADGES & STATUS PILLS */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                4. Badges &amp; Status Pills (999px Radius)
              </h2>
              <p className="text-xs text-[#667085]">
                Semantic indicators for real-time kitchen states and ledger items.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="emerald" dot>
                Eating Confirmed
              </Badge>
              <Badge variant="danger" dot>
                Meal Skipped
              </Badge>
              <Badge variant="amber" dot>
                Cutoff Approaching (42m)
              </Badge>
              <Badge variant="neutral">
                Full Diet (₹80)
              </Badge>
              <Badge variant="neutral">
                Half Diet (₹60)
              </Badge>
              <Badge variant="blue" dot>
                Guest Walk-in
              </Badge>
              <Badge variant="danger">
                Payment Overdue: ₹1,200
              </Badge>
              <Badge variant="emerald" size="sm">
                Active Member
              </Badge>
            </div>
          </section>

          {/* 5. CARDS & ELEVATIONS */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                5. Cards &amp; Surfaces (12px Radius, 1px Border #E4E7EC)
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Standard Surface Card</CardTitle>
                  <CardDescription>
                    Clean 12px radius with subtle border and soft shadow.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-[#475467]">
                    Zero hardcoding. Multi-tenant isolation enforced via Supabase RLS.
                  </p>
                </CardContent>
              </Card>

              <Card elevated>
                <CardHeader>
                  <CardTitle className="text-[#0F5132]">Elevated Interactive Card</CardTitle>
                  <CardDescription>Used for focus elements &amp; live meal states.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-xs font-numeric font-bold">
                    <span>Full Base Rate:</span>
                    <span className="text-[#0F5132]">{formatPaise(8000)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Kitchen Stat Card */}
              <Card className="p-4 bg-gradient-to-br from-white to-[#F9FAFB]">
                <div className="flex items-center justify-between text-xs text-[#667085] mb-2 font-medium">
                  <span className="flex items-center gap-1.5">
                    <ChefHat className="w-4 h-4 text-[#0F5132]" />
                    Tonight&apos;s Plates
                  </span>
                  <Badge variant="emerald" size="sm">Live IST</Badge>
                </div>
                <div className="text-2xl font-extrabold font-numeric text-[#101828]">
                  70 Plates
                </div>
                <p className="text-[11px] text-[#475467] mt-1 font-numeric">
                  48 Full • 22 Half • 14 Skipped
                </p>
              </Card>
            </div>
          </section>

          {/* 6. MODAL & BOTTOMSHEET */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                6. BottomSheet / Modal (Mobile Drawer, Desktop Modal)
              </h2>
              <p className="text-xs text-[#667085]">
                Seamlessly renders as a bottom drawer on mobile with swipe handle and safe-area padding.
              </p>
            </div>

            <div>
              <Button
                variant="primary"
                size="md"
                onClick={() => setIsModalOpen(true)}
              >
                Open Demo BottomSheet / Modal
              </Button>

              <BottomSheet
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Confirm Meal Skip"
                description="Skipping dinner for tonight (Annapurna Tiffin Service)"
              >
                <div className="space-y-4">
                  <div className="p-3.5 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#B45309]">
                    <div className="font-bold flex items-center gap-1.5 mb-1">
                      <Clock className="w-4 h-4" />
                      <span>Cutoff Time: 07:30 PM IST</span>
                    </div>
                    <span>
                      You have 42 minutes left to change your decision. After 7:30 PM, this slot is locked for kitchen prep.
                    </span>
                  </div>

                  <Select
                    label="Reason for Skip (Optional)"
                    options={[
                      { value: "OUT", label: "Eating outside / with friends" },
                      { value: "FASTING", label: "Fasting (Upvas)" },
                      { value: "TRAVEL", label: "Traveling to hometown" },
                      { value: "HEALTH", label: "Not feeling well / light food" },
                    ]}
                  />

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-[#667085]">Credit to Ledger:</span>
                    <span className="text-sm font-bold font-numeric text-[#0F5132]">
                      +₹80 saved
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={() => setIsModalOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="danger"
                      size="lg"
                      onClick={() => setIsModalOpen(false)}
                    >
                      Confirm Skip
                    </Button>
                  </div>
                </div>
              </BottomSheet>
            </div>
          </section>

          {/* 7. ALERTS & NOTIFICATIONS */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                7. Alerts &amp; Banners (Lucide Icons, Zero Emojis)
              </h2>
            </div>

            <div className="space-y-3">
              <Alert variant="success" title="Meal Confirmed">
                Your Full Diet dinner plate is locked for tonight. Kitchen headcount updated.
              </Alert>
              <Alert variant="warning" title="Cutoff Lock In 42 Minutes">
                Dinner skip deadline is 07:30 PM IST. Changes cannot be made after cutoff.
              </Alert>
              <Alert variant="danger" title="Payment Dues Reminder">
                Monthly mess dues of ₹2,400 are pending for October. Please clear via UPI.
              </Alert>
              <Alert variant="info" title="Special Sunday Feast">
                Special Paneer Tikka + Gulab Jamun included in dinner today at no extra charge.
              </Alert>
            </div>
          </section>

          {/* 8. SKELETON LOADERS */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                8. Skeleton Placeholders (Matching Height Shimmer)
              </h2>
              <p className="text-xs text-[#667085]">
                Exact height matches live meal card and stats card to eliminate layout shifts (CLS).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <MealCardSkeleton />
              <div className="space-y-3">
                <StatCardSkeleton />
                <StatCardSkeleton />
              </div>
            </div>
          </section>

          {/* 9. EMPTY STATES */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                9. Empty States
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <EmptyState
                icon={<ReceiptText className="w-6 h-6" />}
                title="No Skips Recorded"
                description="You haven't skipped any meals this month. Every day you enjoyed delicious hot tiffin!"
                actionLabel="View Meal History"
                onAction={() => alert("History clicked")}
              />

              <EmptyState
                icon={<Users className="w-6 h-6" />}
                title="No Registered Members Yet"
                description="Share your unique mess code ANNAP1 with hostel students to start building your khata."
                actionLabel="Copy Mess Join Link"
                onAction={() => alert("Link copied")}
              />
            </div>
          </section>

          {/* 10. ADAPTIVE APPSHELL PREVIEW */}
          <section className="space-y-4">
            <div className="border-b border-[#E4E7EC] pb-2">
              <h2 className="text-lg font-bold text-[#101828]">
                10. Adaptive AppShell (Student &amp; Owner Modes)
              </h2>
              <p className="text-xs text-[#667085]">
                Interactive preview of the full AppShell shell with mobile bottom nav and desktop 240px sidebar.
              </p>
            </div>

            <div className="rounded-xl border border-[#E4E7EC] overflow-hidden bg-[#F6F7F9]">
              <AppShell
                role="customer"
                activeTab={activeAppShellTab}
                onTabChange={setActiveAppShellTab}
                messName="Annapurna Tiffin Service"
                messCode="ANNAP1"
                userName="Rahul Sharma"
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-[#101828]">
                        {activeAppShellTab === "today" && "Today's Meals"}
                        {activeAppShellTab === "menu" && "Weekly Mess Menu"}
                        {activeAppShellTab === "passbook" && "Student Passbook & Dues"}
                        {activeAppShellTab === "account" && "My Account & Settings"}
                        {activeAppShellTab === "kitchen" && "Live Kitchen Headcount"}
                        {activeAppShellTab === "members" && "Mess Members"}
                        {activeAppShellTab === "dues" && "Monthly Dues Collection"}
                      </h2>
                      <p className="text-xs text-[#475467]">
                        Active Mess: Annapurna Tiffin (Kothrud, Pune)
                      </p>
                    </div>
                    <Badge variant="emerald" dot>
                      Dinner Active
                    </Badge>
                  </div>

                  <LiveMealCard />
                </div>
              </AppShell>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
