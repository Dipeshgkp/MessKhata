"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ChefHat,
  Clock,
  ReceiptText,
  ShieldCheck,
  Building2,
  MapPin,
  ArrowRight,
  LogIn,
  Store,
  CheckCircle2,
  Sparkles,
  Compass,
  LogOut,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PublicMessDiscovery } from "@/components/discovery/PublicMessDiscovery";
import { PublicMessCardData } from "@/app/actions/customerActions";
import { formatPaise } from "@/lib/domain/currency";
import { createClient } from "@/lib/supabase/client";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface SearchedMessResult {
  name: string;
  slug: string;
  city: string;
  address: string;
}

export default function LandingPageClient({
  initialMesses = [],
}: {
  initialMesses?: PublicMessCardData[];
} = {}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [messCode, setMessCode] = useState("");
  const [searchedMess, setSearchedMess] = useState<SearchedMessResult | null>(null);
  const [searchError, setSearchError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  // Authenticated user session for dynamic header
  const [userSession, setUserSession] = useState<{
    email: string;
    displayName: string;
    role: "owner" | "customer" | "founder";
    hasOwnedMess: boolean;
    hasApprovedMembership: boolean;
    hasPendingMembership: boolean;
  } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (user) {
        const userEmail = (user.email || "").trim().toLowerCase();
        const founderAllowlist = (process.env.NEXT_PUBLIC_FOUNDER_ADMIN_EMAILS || "founder@messkhata.in,admin@messkhata.in,dpyadav4200@gmail.com")
          .split(",")
          .map((e) => e.trim().toLowerCase());
        const isFounder = founderAllowlist.includes(userEmail);

        let role: "owner" | "customer" | "founder" = isFounder ? "founder" : "customer";

        const [profileRes, messesRes, memsRes] = await Promise.all([
          supabase.from("profiles").select("active_role, full_name").eq("id", user.id).maybeSingle(),
          supabase.from("messes").select("id").eq("owner_id", user.id).limit(1),
          supabase.from("memberships").select("id, status").eq("customer_id", user.id),
        ]);

        const hasOwnedMess = Boolean(messesRes.data && messesRes.data.length > 0);
        const mems = memsRes.data || [];
        const hasApprovedMembership = mems.some((m: any) => m.status === "approved" || m.status === "active");
        const hasPendingMembership = mems.some((m: any) => m.status === "pending");

        if (!isFounder) {
          if (hasOwnedMess) {
            role = "owner";
          } else if (hasApprovedMembership || hasPendingMembership || (profileRes.data as any)?.active_role === "customer") {
            role = "customer";
          } else if ((profileRes.data as any)?.active_role === "owner") {
            role = "owner";
          }
        }

        const name =
          user.user_metadata?.full_name ||
          (profileRes.data as any)?.full_name ||
          user.email?.split("@")[0] ||
          "User";

        setUserSession({
          email: user.email || "",
          displayName: name,
          role,
          hasOwnedMess,
          hasApprovedMembership,
          hasPendingMembership,
        });

        // Auto-redirect authenticated users if they opened root "/" directly without ?landing=true
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const isExplicitLanding = params.get("landing") === "true";

          if (!isExplicitLanding) {
            if (isFounder) {
              router.replace("/admin");
              return;
            }
            if (hasOwnedMess) {
              router.replace("/owner/kitchen");
              return;
            }
            if (role === "owner" && !hasApprovedMembership && !hasPendingMembership) {
              router.replace("/owner/setup");
              return;
            }
            if (hasApprovedMembership) {
              router.replace("/customer/today");
              return;
            }
            if (hasPendingMembership) {
              router.replace("/customer/pending");
              return;
            }
            router.replace("/join");
            return;
          }
        }
      }
    });
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUserSession(null);
    router.refresh();
  };

  const handleSearchMess = async (codeToSearch?: string) => {
    const code = (codeToSearch || messCode).trim().toUpperCase();
    if (!code) {
      setSearchError("Please enter a 6-character mess code");
      return;
    }
    setSearchError("");
    setIsSearching(true);

    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("messes")
        .select("name, slug, address")
        .eq("join_code", code)
        .maybeSingle();

      const messData = data as any;
      if (messData) {
        setSearchedMess({
          name: messData.name,
          slug: messData.slug,
          city: messData.address?.split(",").slice(-1)[0]?.trim() || "India",
          address: messData.address || "",
        });
      } else {
        setSearchedMess(null);
        setSearchError(`No mess found with code "${code}". Please check with your mess owner.`);
      }
    } catch {
      setSearchedMess(null);
      setSearchError(`Unable to lookup mess code. Please check your connection.`);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132] overflow-x-hidden w-full max-w-full">
      {/* ========================================================= */}
      {/* STICKY TOP NAVBAR                                         */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC]">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-6 h-14 max-w-7xl mx-auto">
          <Link href="/" className="hover:opacity-95 transition-opacity shrink-0">
            <span className="sm:hidden">
              <MessKhataLogo size="sm" withBadge={false} className="gap-1.5" />
            </span>
            <span className="hidden sm:inline-flex">
              <MessKhataLogo size="md" withBadge />
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475467]">
            <a href="#features" className="hover:text-[#101828] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#101828] transition-colors">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0" suppressHydrationWarning>
            <LanguageSwitcher />
            {userSession ? (
              <>
                <Link
                  href={
                    userSession.role === "founder"
                      ? "/admin"
                      : userSession.hasOwnedMess
                        ? "/owner/kitchen"
                        : userSession.hasApprovedMembership
                          ? "/customer/today"
                          : userSession.hasPendingMembership
                            ? "/customer/pending"
                            : userSession.role === "owner"
                              ? "/owner/setup"
                              : "/join"
                  }
                  className="h-9 px-2.5 sm:px-3 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26] whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 shadow-sm transition-colors select-none"
                >
                  <span className="hidden sm:inline">
                    {userSession.role === "founder"
                      ? "Admin Panel →"
                      : userSession.hasOwnedMess
                        ? "Kitchen Dashboard →"
                        : userSession.hasApprovedMembership
                          ? "Today's Meal →"
                          : userSession.hasPendingMembership
                            ? "Pending Approval →"
                            : userSession.role === "owner"
                              ? "Set Up Mess →"
                              : `${t("findJoinMess")} →`}
                  </span>
                  <span className="sm:hidden">
                    {userSession.role === "founder"
                      ? "Admin →"
                      : userSession.hasOwnedMess
                        ? "Kitchen →"
                        : userSession.hasApprovedMembership
                          ? "Today's Meal →"
                          : userSession.hasPendingMembership
                            ? "Pending →"
                            : userSession.role === "owner"
                              ? "Setup →"
                              : "Join →"}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="h-9 px-2 sm:px-2.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg whitespace-nowrap inline-flex items-center gap-1 transition-colors select-none cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline">{t("signOut")}</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="h-9 px-2.5 sm:px-3 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26] whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 shadow-sm transition-colors select-none"
              >
                {t("signIn")}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* HERO SECTION WITH TWO DISTINCT ROLE ENTRY CARDS           */}
      {/* ========================================================= */}
      <section className="pt-8 sm:pt-14 pb-12 sm:pb-16 px-4 sm:px-6 max-w-6xl mx-auto w-full">
        <div className="space-y-6 text-left max-w-3xl">
          <Badge variant="emerald" size="md" dot className="shadow-xs">
            {t("brandTagline")}
          </Badge>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#101828] tracking-tight leading-[1.15]">
            {t("heroHeadline")}
          </h1>

          <p className="text-sm sm:text-base text-[#475467] leading-relaxed">
            {t("heroSubheadline")}
          </p>
        </div>

        {/* Two Distinct Role Cards: Side-by-Side on Desktop, Stacked on Mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6 items-stretch mt-8 sm:mt-10">
          {/* Card 1: FOR STUDENTS & DINERS */}
          <Card elevated className="p-5 sm:p-6 border-[#A7F3D0]/60 bg-gradient-to-b from-white to-[#F9FAFB] flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge variant="emerald" size="sm" dot>
                  {t("forStudents")}
                </Badge>
                <span className="text-[11px] font-semibold text-[#0F5132] bg-[#ECFDF3] px-2 py-0.5 rounded border border-[#A7F3D0]">
                  100% Free
                </span>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-black text-[#101828] tracking-tight">
                  Join Your Mess or Check Tonight&apos;s Tiffin
                </h3>
                <p className="text-xs sm:text-sm text-[#475467] mt-1 leading-relaxed">
                  Enter your 6-character mess code from your table standee or mess owner to check menus and mark daily meal skips.
                </p>
              </div>

              {/* Form Input + Action */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder={t("enterMessCodePlaceholder")}
                      value={messCode}
                      onChange={(e) => {
                        setMessCode(e.target.value.toUpperCase());
                        setSearchError("");
                      }}
                      isMono
                      maxLength={6}
                      error={searchError}
                      leftIcon={<Store className="w-4 h-4 text-[#667085]" />}
                    />
                  </div>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => handleSearchMess()}
                    isLoading={isSearching}
                    leftIcon={<Search className="w-4 h-4" />}
                    className="sm:w-auto w-full font-bold whitespace-nowrap"
                  >
                    {t("findJoinMess")}
                  </Button>
                </div>
              </div>

              {/* Search Result Preview */}
              {searchedMess && (
                <div className="p-3.5 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl text-left animate-in fade-in">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F5132]">
                        <CheckCircle2 className="w-4 h-4 text-[#0F5132]" />
                        <span>Verified Mess Found</span>
                      </div>
                      <h4 className="text-sm font-bold text-[#101828] mt-0.5">
                        {searchedMess.name}
                      </h4>
                      <p className="text-xs text-[#475467] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#0F5132] shrink-0" />
                        {searchedMess.address ? `${searchedMess.address}, ` : ""}{searchedMess.city}
                      </p>
                    </div>
                    <Link
                      href={searchedMess.slug ? `/join/${searchedMess.slug}` : `/join?code=${messCode}`}
                      className="inline-flex items-center justify-center font-bold rounded-lg transition-colors h-9 px-3 text-xs gap-1 min-h-[36px] bg-[#0F5132] text-white hover:bg-[#0B3D26] shadow-sm select-none shrink-0"
                    >
                      <span>Enter Mess</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Card Footer Links */}
            <div className="mt-5 pt-3 border-t border-[#F2F4F7] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <Link
                href="/login?role=student"
                className="text-[#0F5132] font-semibold hover:underline flex items-center gap-1 group text-xs sm:text-[13px]"
              >
                <span>Already a member? Student Sign In &rarr;</span>
              </Link>
              <a
                href="#discovery"
                className="text-[#475467] hover:text-[#0F5132] font-medium flex items-center gap-1 transition-colors text-xs"
              >
                <Compass className="w-3.5 h-3.5 text-[#0F5132]" />
                <span>Browse Open Messes &darr;</span>
              </a>
            </div>
          </Card>

          {/* Card 2: FOR MESS & TIFFIN OWNERS */}
          <Card elevated className="p-5 sm:p-6 border-[#E4E7EC] bg-white flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge variant="blue" size="sm" dot>
                  {t("forOwners")}
                </Badge>
                <span className="text-[11px] font-semibold text-[#175CD3] bg-[#EFF8FF] px-2 py-0.5 rounded border border-[#B2DDFF]">
                  14-Day Free Trial
                </span>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-black text-[#101828] tracking-tight">
                  Run Your Kitchen &amp; Khata Digitally
                </h3>
                <p className="text-xs sm:text-sm text-[#475467] mt-1 leading-relaxed">
                  Complete kitchen operations and billing system built specifically for Indian mess &amp; tiffin centers.
                </p>
              </div>

              {/* 3 Value Highlight Bullets */}
              <ul className="space-y-2.5 text-xs sm:text-[13px] text-[#344054]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
                  <span><strong>Daily headcount before cutoff:</strong> Stop ghost cooking and save ₹5,000+ monthly on food waste.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
                  <span><strong>Automated monthly khata:</strong> Exact ₹0.01 calculation with 1-tap WhatsApp bill reminders.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
                  <span><strong>Table standee QR:</strong> Instant 1-tap student onboarding with zero paper registers.</span>
                </li>
              </ul>

              {/* Primary Action Button */}
              <div className="pt-1">
                <Link
                  href="/login?role=owner&redirect=%2Fowner%2Fsetup"
                  className="w-full inline-flex items-center justify-center font-bold rounded-lg transition-colors text-sm px-4 h-11 min-h-[44px] bg-[#0F5132] text-white hover:bg-[#0B3D26] shadow-sm select-none gap-2"
                >
                  <ChefHat className="w-4 h-4" />
                  <span>{t("registerMess")} &rarr;</span>
                </Link>
              </div>
            </div>

            {/* Card Footer Links */}
            <div className="mt-5 pt-3 border-t border-[#F2F4F7] flex items-center justify-between text-xs">
              <Link
                href="/login?role=owner&redirect=%2Fowner%2Fkitchen"
                className="text-[#0F5132] font-semibold hover:underline flex items-center gap-1 group text-xs sm:text-[13px]"
              >
                <span>Already registered? Owner Sign In &rarr;</span>
              </Link>
              <span className="text-[11px] text-[#667085] hidden sm:inline">Zero hardware required</span>
            </div>
          </Card>
        </div>
      </section>

      {/* ========================================================= */}
      {/* PUBLIC MESS DISCOVERY SECTION                             */}
      {/* ========================================================= */}
      <section id="discovery" className="py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto w-full">
        <PublicMessDiscovery
          title="Browse Open Messes Near Your Campus"
          subtitle="Explore verified kitchens accepting new student memberships. Phone &amp; UPI remain private until owner approves."
          defaultExpanded={true}
          initialMesses={initialMesses}
        />
      </section>

      {/* ========================================================= */}
      {/* 3-CARD FEATURE GRID                                       */}
      {/* ========================================================= */}
      <section id="features" className="py-12 sm:py-16 bg-white border-y border-[#E4E7EC] px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <Badge variant="amber" size="sm">
              Engineered For Profitability &amp; Peace of Mind
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#101828] tracking-tight">
              Three critical fixes for every mess owner
            </h2>
            <p className="text-xs sm:text-sm text-[#475467] leading-relaxed">
              Replace messy WhatsApp group messages and physical paper registers with structured digital workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* Feature 1 */}
            <Card className="p-6 flex flex-col justify-between hover:border-[#0F5132]/40 transition-colors">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] mb-4">
                  <ChefHat className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#101828] mb-2">
                  Instant Kitchen Headcount
                </h3>
                <p className="text-xs sm:text-sm text-[#475467] leading-relaxed mb-4">
                  Know exact plate requirements before grocery buying and cooking starts. Split into Full diets, Half diets, and custom rotis. Stop cooking for ghost customers.
                </p>
              </div>
              <div className="p-3 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC] text-xs font-numeric">
                <div className="flex justify-between py-0.5">
                  <span className="text-[#475467]">Full Thalis:</span>
                  <span className="font-bold text-[#101828]">48 plates</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-[#475467]">Half Thalis:</span>
                  <span className="font-bold text-[#101828]">22 plates</span>
                </div>
                <div className="flex justify-between py-0.5 border-t border-[#E4E7EC] mt-1 pt-1 text-[#0F5132] font-bold">
                  <span>Groceries Saved Today:</span>
                  <span>~₹740</span>
                </div>
              </div>
            </Card>

            {/* Feature 2 */}
            <Card className="p-6 flex flex-col justify-between hover:border-[#B45309]/40 transition-colors">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309] mb-4">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#101828] mb-2">
                  Cutoff-Enforced Meal Skips
                </h3>
                <p className="text-xs sm:text-sm text-[#475467] leading-relaxed mb-4">
                  Students skip meals in 1-tap before the cutoff timer (e.g. 10:30 AM for lunch, 05:30 PM for dinner). The app locks automatically. No late WhatsApp excuses.
                </p>
              </div>
              <div className="p-3 bg-[#FEF3C7]/40 rounded-lg border border-[#FDE68A] text-xs">
                <div className="flex items-center justify-between text-[#B45309] font-bold mb-1">
                  <span>Auto-Lock Rule</span>
                  <span className="font-numeric">Owner Cutoff IST</span>
                </div>
                <p className="text-[11px] text-[#78350F]">
                  Once the kitchen lights fire up, skips are strictly locked. No post-cooking refund debates.
                </p>
              </div>
            </Card>

            {/* Feature 3 */}
            <Card className="p-6 flex flex-col justify-between hover:border-[#0F5132]/40 transition-colors">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] mb-4">
                  <ReceiptText className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#101828] mb-2">
                  Transparent Monthly Ledger
                </h3>
                <p className="text-xs sm:text-sm text-[#475467] leading-relaxed mb-4">
                  Every meal, portion, and skip is recorded with exact billing accuracy. Parents and students get a tamper-proof WhatsApp bill with full audit trails on the 1st of every month.
                </p>
              </div>
              <div className="p-3 bg-[#F9FAFB] rounded-lg border border-[#E4E7EC] text-xs font-numeric">
                <div className="flex justify-between py-0.5">
                  <span className="text-[#475467]">Meals Consumed:</span>
                  <span className="font-bold text-[#101828]">52 plates</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-[#475467]">Verified Skips:</span>
                  <span className="font-bold text-[#0F5132]">-8 meals</span>
                </div>
                <div className="flex justify-between py-0.5 border-t border-[#E4E7EC] mt-1 pt-1 font-bold">
                  <span className="text-[#101828]">Due Balance:</span>
                  <span className="text-[#0F5132]">₹3,840</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* HOW IT WORKS / VALUE PROPOSITION                          */}
      {/* ========================================================= */}
      <section id="how-it-works" className="py-12 bg-[#0F5132] text-white px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="px-3 py-1 rounded-full bg-[#1A6342] text-[#A7F3D0] text-xs font-bold uppercase tracking-wider">
              Simple 3-Step Flow
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              How MessKhata Works For Mess Owners &amp; Students
            </h2>
            <p className="text-xs sm:text-sm text-[#A7F3D0]">
              Say goodbye to disputes, ghost cooking, and paper ledger headaches.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-[#145A38] border border-[#27794E] space-y-3">
              <span className="w-8 h-8 rounded-full bg-[#A7F3D0] text-[#0F5132] font-black flex items-center justify-center text-sm font-numeric">
                1
              </span>
              <h4 className="text-base font-bold text-white">Owner Publishes Schedule</h4>
              <p className="text-xs text-[#D1FAE5] leading-relaxed">
                Set lunch &amp; dinner timings, half/full thali prices, and daily cutoff hours in under 5 minutes.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#145A38] border border-[#27794E] space-y-3">
              <span className="w-8 h-8 rounded-full bg-[#A7F3D0] text-[#0F5132] font-black flex items-center justify-center text-sm font-numeric">
                2
              </span>
              <h4 className="text-base font-bold text-white">Students Join via 6-Char Code</h4>
              <p className="text-xs text-[#D1FAE5] leading-relaxed">
                Share your unique code or dining table standee QR. Students pick their preferred plan and submit join requests.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#145A38] border border-[#27794E] space-y-3">
              <span className="w-8 h-8 rounded-full bg-[#A7F3D0] text-[#0F5132] font-black flex items-center justify-center text-sm font-numeric">
                3
              </span>
              <h4 className="text-base font-bold text-white">Automated Headcount &amp; Billing</h4>
              <p className="text-xs text-[#D1FAE5] leading-relaxed">
                Students skip meals before cutoff. Kitchen counts update in real-time. Monthly WhatsApp ledgers balance automatically.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* FOOTER                                                    */}
      {/* ========================================================= */}
      <footer className="mt-auto bg-white border-t border-[#E4E7EC] py-8 px-4 sm:px-6 text-xs text-[#667085]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MessKhataLogo size="sm" withBadge />
            <span>&copy; 2026 MessKhata. Designed for Indian tiffin services.</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <a href="#features" className="hover:text-[#101828] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#101828] transition-colors">
              How It Works
            </a>
            <Link href="/join" className="hover:text-[#101828] transition-colors">
              Browse Open Messes
            </Link>
            <Link
              href="/login?role=owner&redirect=%2Fowner%2Fsetup"
              className="hover:text-[#101828] font-semibold text-[#0F5132] transition-colors"
            >
              {t("registerMess")}
            </Link>
            <Link href="/privacy" className="hover:text-[#101828] transition-colors">
              {t("privacyLink")}
            </Link>
            <Link href="/terms" className="hover:text-[#101828] transition-colors">
              {t("termsLink")}
            </Link>
            <Link href="/support" className="hover:text-[#101828] transition-colors">
              {t("supportLink")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
