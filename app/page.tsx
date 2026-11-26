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
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PublicMessDiscovery } from "@/components/discovery/PublicMessDiscovery";
import { formatPaise } from "@/lib/domain/currency";
import { createClient } from "@/lib/supabase/client";

interface SearchedMessResult {
  name: string;
  slug: string;
  city: string;
  address: string;
}

export default function LandingPage() {
  const router = useRouter();
  const [messCode, setMessCode] = useState("");
  const [searchedMess, setSearchedMess] = useState<SearchedMessResult | null>(null);
  const [searchError, setSearchError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isOwnerRegisterOpen, setIsOwnerRegisterOpen] = useState(false);
  const [loginPhone, setLoginPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  // Authenticated user session for dynamic header
  const [userSession, setUserSession] = useState<{
    email: string;
    displayName: string;
    role: "owner" | "customer" | "founder";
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

        if (!isFounder) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("active_role")
            .eq("id", user.id)
            .maybeSingle();

          if ((profile as any)?.active_role === "owner") {
            role = "owner";
          }
        }

        const name =
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "User";

        setUserSession({
          email: user.email || "",
          displayName: name,
          role,
        });
      }
    });
  }, []);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUserSession(null);
    router.refresh();
  };

  // Register Modal Form State
  const [regMessName, setRegMessName] = useState("");
  const [regOwnerName, setRegOwnerName] = useState("");
  const [regCity, setRegCity] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regError, setRegError] = useState("");

  const handleRegisterOwner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regMessName.trim() || regMessName.trim().length < 2) {
      setRegError("Please enter your Mess / Tiffin name.");
      return;
    }
    if (!regPhone.trim() || regPhone.replace(/\D/g, "").length < 10) {
      setRegError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setRegError("");
    setIsOwnerRegisterOpen(false);
    const query = new URLSearchParams({
      name: regMessName.trim(),
      owner: regOwnerName.trim(),
      city: regCity.trim(),
      phone: regPhone.replace(/\D/g, ""),
    }).toString();
    router.push(`/owner/setup?${query}`);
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
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="hover:opacity-95 transition-opacity shrink-0">
            <span className="sm:hidden">
              <MessKhataLogo size="sm" withBadge={false} />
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
            {userSession ? (
              <>
                <Link
                  href={
                    userSession.role === "founder"
                      ? "/admin"
                      : userSession.role === "owner"
                      ? "/owner/kitchen"
                      : "/customer/today"
                  }
                  className="inline-flex items-center justify-center font-bold rounded-lg transition-colors text-xs px-2.5 sm:px-4 h-10 min-h-[44px] whitespace-nowrap bg-[#0F5132] text-white hover:bg-[#0B3D26] shadow-sm select-none"
                >
                  <span className="hidden sm:inline">
                    {userSession.role === "founder"
                      ? "Open Admin Panel →"
                      : userSession.role === "owner"
                      ? "Open Kitchen Dashboard →"
                      : "Open My Khata →"}
                  </span>
                  <span className="sm:hidden">
                    {userSession.role === "founder"
                      ? "Admin →"
                      : userSession.role === "owner"
                      ? "Kitchen →"
                      : "My Khata →"}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center justify-center font-semibold rounded-lg transition-colors text-xs text-[#667085] hover:text-[#B42318] hover:bg-[#FEF3F2] px-2 sm:px-3 h-10 min-h-[44px] select-none border border-transparent hover:border-[#FECDCA]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                {/* 1. Sign In (ghost / outline button linking to /login for Students & Owners) */}
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center font-medium rounded-lg transition-colors text-xs font-semibold text-[#344054] hover:text-[#0F5132] px-2.5 sm:px-3.5 h-10 min-h-[44px] select-none"
                >
                  Sign In
                </Link>

                {/* 2. Register Mess (primary emerald button linking to /login?role=owner) */}
                <Link
                  href="/login?role=owner"
                  className="inline-flex items-center justify-center font-medium rounded-lg transition-colors text-xs font-bold px-3 sm:px-4 h-10 min-h-[44px] whitespace-nowrap bg-[#0F5132] text-white hover:bg-[#0B3D26] shadow-sm select-none"
                >
                  Register Mess
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* SPLIT HERO SECTION                                        */}
      {/* ========================================================= */}
      <section className="pt-8 sm:pt-14 pb-12 sm:pb-20 px-4 sm:px-6 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Headlines & Quick Actions */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <Badge variant="emerald" size="md" dot className="shadow-xs">
              Built for Indian Mess &amp; Tiffin Businesses
            </Badge>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#101828] tracking-tight leading-[1.15]">
              Daily tiffin tracking &amp; mess khata,{" "}
              <span className="text-[#0F5132] underline decoration-[#A7F3D0] decoration-wavy decoration-2">
                without the WhatsApp chaos.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#475467] max-w-xl leading-relaxed">
              Real-time kitchen headcounts before cooking begins. Strict cutoff-enforced meal skips in 1-tap. Transparent monthly ledgers with exact ₹0.01 billing accuracy and zero end-of-month disputes.
            </p>

            {/* Student Quick-Join Card */}
            <Card elevated className="p-4 sm:p-5 border-[#A7F3D0]/60 bg-gradient-to-b from-white to-[#F9FAFB]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                    <Search className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#101828]">
                      Student Quick-Join
                    </h3>
                    <p className="text-[11px] text-[#667085]">
                      Enter your mess 6-character code to view tonight&apos;s menu &amp; mark skips
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1">
                  <Input
                    placeholder="Enter 6-char Mess Code"
                    value={messCode}
                    onChange={(e) => {
                      setMessCode(e.target.value.toUpperCase());
                      setSearchError("");
                    }}
                    isMono
                    maxLength={6}
                    error={searchError}
                    leftIcon={<Store className="w-4 h-4" />}
                  />
                </div>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleSearchMess()}
                  isLoading={isSearching}
                  leftIcon={<Search className="w-4 h-4" />}
                  className="sm:w-auto w-full"
                >
                  Find Mess
                </Button>
              </div>

              {/* Returning Student Sign-In Link */}
              <div className="mt-3 pt-2.5 border-t border-[#F2F4F7] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <Link
                  href="/login?role=student"
                  className="text-[#0F5132] font-semibold hover:underline flex items-center gap-1.5 group text-xs sm:text-[13px]"
                >
                  <span>Already joined a mess? Sign in to your Khata</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#0F5132] group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <a
                  href="#discovery"
                  className="text-[12px] text-[#475467] hover:text-[#0F5132] font-semibold flex items-center gap-1 transition-colors"
                >
                  <Compass className="w-3.5 h-3.5 text-[#0F5132]" />
                  <span>Browse Open Messes &darr;</span>
                </a>
              </div>

              {/* Search Result Preview */}
              {searchedMess && (
                <div className="mt-4 p-3.5 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl text-left animate-in fade-in">
                  <div className="flex items-start justify-between">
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
                      className="inline-flex items-center justify-center font-medium rounded-lg transition-colors h-9 px-3 text-xs gap-1.5 min-h-[36px] bg-[#0F5132] text-white hover:bg-[#0B3D26] shadow-sm select-none"
                    >
                      <span>Enter Mess</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </Card>

            {/* Owner CTA Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Button
                variant="outline-emerald"
                size="lg"
                onClick={() => setIsOwnerRegisterOpen(true)}
                leftIcon={<ChefHat className="w-5 h-5 text-[#0F5132]" />}
                className="w-full sm:w-auto whitespace-nowrap"
              >
                Register Mess (14-Day Free Trial)
              </Button>
              <div className="flex items-center gap-2 text-xs text-[#475467]">
                <ShieldCheck className="w-4 h-4 text-[#0F5132]" />
                <span>Zero hardware required • Works on any Android/iOS</span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean 3-Step Value Card */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-md bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-[#F2F4F7]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132]">
                    <ReceiptText className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#101828]">How MessKhata Works</h3>
                    <p className="text-[11px] text-[#667085]">Zero paper registers • Zero WhatsApp chaos</p>
                  </div>
                </div>
                <Badge variant="emerald" size="sm" dot>Live System</Badge>
              </div>

              <div className="mt-5 space-y-4">
                {/* Step 1 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-full bg-[#ECFDF3] text-[#0F5132] font-black text-xs flex items-center justify-center shrink-0 border border-[#A7F3D0]">
                    1
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#101828]">Scan Standee QR or Enter Code</h4>
                    <p className="text-[11px] sm:text-xs text-[#475467] mt-0.5 leading-relaxed">
                      Find your mess using their unique 6-character code or scan the QR placed at the kitchen counter.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-full bg-[#ECFDF3] text-[#0F5132] font-black text-xs flex items-center justify-center shrink-0 border border-[#A7F3D0]">
                    2
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#101828]">Skip Before Cutoff in 1 Tap</h4>
                    <p className="text-[11px] sm:text-xs text-[#475467] mt-0.5 leading-relaxed">
                      Mark skips before kitchen cooking begins. The cook gets exact headcount; you never pay for uneaten meals.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-full bg-[#ECFDF3] text-[#0F5132] font-black text-xs flex items-center justify-center shrink-0 border border-[#A7F3D0]">
                    3
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#101828]">Transparent Passbook Khata</h4>
                    <p className="text-[11px] sm:text-xs text-[#475467] mt-0.5 leading-relaxed">
                      Every eaten meal, portion change, and UPI/Cash payment is recorded in real time. Zero month-end disputes.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#F2F4F7] flex items-center justify-between text-xs text-[#667085]">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#0F5132]" />
                  <span className="font-medium text-[#344054]">DPDP Act Compliant</span>
                </div>
                <span className="font-semibold text-[#0F5132]">100% Free for Diners</span>
              </div>
            </div>
          </div>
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

          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-[#101828]">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#101828]">
              Terms
            </Link>
            <Link href="/support" className="hover:text-[#101828]">
              Help &amp; Support
            </Link>
            <Link href="/login" className="hover:text-[#101828]">
              Owner Portal
            </Link>
            <Link href="/owner/setup" className="hover:text-[#101828]">
              Register Mess
            </Link>
          </div>
        </div>
      </footer>

      {/* ========================================================= */}
      {/* LOGIN MODAL (BOTTOMSHEET ON MOBILE, MODAL ON DESKTOP)     */}
      {/* ========================================================= */}
      <BottomSheet
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          setOtpSent(false);
        }}
        title="Owner Login"
        description="Access your kitchen headcount, members list, and monthly billing ledger."
      >
        <div className="space-y-4">
          {!otpSent ? (
            <>
              <Input
                label="Mobile Number or Email"
                placeholder="98765 43210 or owner@mess.com"
                value={loginPhone}
                onChange={(e) => setLoginPhone(e.target.value)}
                hint="We will send a 6-digit OTP or Magic Link"
              />
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => setOtpSent(true)}
              >
                Send Login OTP
              </Button>
            </>
          ) : (
            <>
              <div className="p-3 bg-[#ECFDF3] border border-[#A7F3D0] rounded-lg text-xs text-[#0F5132] font-medium">
                Enter the 6-digit verification code sent to {loginPhone || "your phone"}.
              </div>
              <Input
                label="Enter 6-Digit OTP"
                placeholder="6-digit OTP"
                isMono
                maxLength={6}
              />
              <Link
                href="/owner/kitchen"
                className="w-full inline-flex items-center justify-center font-medium rounded-lg transition-colors h-12 px-6 text-base gap-2.5 min-h-[48px] bg-[#0F5132] text-white hover:bg-[#0B3D26] shadow-sm select-none"
                onClick={() => setIsLoginModalOpen(false)}
              >
                Verify &amp; Enter Dashboard
              </Link>
            </>
          )}
        </div>
      </BottomSheet>

      {/* ========================================================= */}
      {/* OWNER REGISTER MODAL                                      */}
      {/* ========================================================= */}
      <BottomSheet
        isOpen={isOwnerRegisterOpen}
        onClose={() => {
          setIsOwnerRegisterOpen(false);
          setRegError("");
        }}
        title="Register Your Mess"
        description="Get your 6-character mess code in 2 minutes. Start taking headcount tomorrow morning."
      >
        <form onSubmit={handleRegisterOwner} className="space-y-3.5">
          {regError && (
            <p className="text-xs text-[#B42318] font-semibold bg-[#FEF3F2] p-2 rounded-lg border border-[#FECDCA]">
              {regError}
            </p>
          )}
          <Input
            label="Mess / Tiffin Name"
            placeholder="e.g. Sai Krupa Tiffin & Mess"
            value={regMessName}
            onChange={(e) => {
              setRegMessName(e.target.value);
              setRegError("");
            }}
            required
          />
          <Input
            label="Owner Name"
            placeholder="e.g. Rajesh Kumar"
            value={regOwnerName}
            onChange={(e) => setRegOwnerName(e.target.value)}
          />
          <Input
            label="City / Area"
            placeholder="e.g. Pune, Kothrud"
            value={regCity}
            onChange={(e) => setRegCity(e.target.value)}
          />
          <Input
            label="WhatsApp Phone Number"
            placeholder="e.g. 98220 12345"
            value={regPhone}
            onChange={(e) => {
              setRegPhone(e.target.value);
              setRegError("");
            }}
            required
          />
          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
            >
              Create Mess &amp; Generate Code
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
