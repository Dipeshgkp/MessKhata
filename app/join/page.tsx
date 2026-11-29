"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Store,
  Search,
  ArrowRight,
  ShieldCheck,
  Building2,
  CheckCircle2,
  MapPin,
  LogOut,
} from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PublicMessDiscovery } from "@/components/discovery/PublicMessDiscovery";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { createClient } from "@/lib/supabase/client";
import { MessJoinSkeleton } from "@/components/join/MessJoinSkeleton";

function JoinFinderContent() {
  const router = useRouter();
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const codeParam = searchParams.get("code") || "";

  const [messCode, setMessCode] = useState(codeParam.toUpperCase());
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [foundMess, setFoundMess] = useState<{
    name: string;
    slug: string;
    address: string;
  } | null>(null);

  const [userSession, setUserSession] = useState<{
    email: string;
    displayName: string;
    role: "owner" | "customer" | "founder" | null;
    hasApprovedMembership: boolean;
    hasPendingMembership: boolean;
    hasOwnedMess: boolean;
  } | null>(null);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUserSession(null);
    router.refresh();
  };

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
          hasApprovedMembership,
          hasPendingMembership,
          hasOwnedMess,
        });
      }
    });
  }, []);

  const handleLookup = async (codeToSearch?: string) => {
    const code = (codeToSearch || messCode).trim().toUpperCase();
    if (!code || code.length < 4) {
      setSearchError("Please enter a valid 6-character mess code.");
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

      if (data && (data as any).slug) {
        const mess = data as any;
        setFoundMess({
          name: mess.name,
          slug: mess.slug,
          address: mess.address || "",
        });
      } else {
        setFoundMess(null);
        setSearchError(`No mess found for code "${code}". Please check with your mess owner.`);
      }
    } catch {
      setSearchError("Failed to verify mess code. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (codeParam) {
      router.replace(`/join/${codeParam.trim().toUpperCase()}`);
    }
  }, [codeParam, router]);

  if (codeParam) {
    return <MessJoinSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col justify-between antialiased selection:bg-[#ECFDF3] selection:text-[#0F5132]">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC]">
        <div className="flex items-center justify-between gap-2 px-3 sm:px-6 h-14 max-w-7xl mx-auto" suppressHydrationWarning>
          <Link href="/" className="hover:opacity-95 transition-opacity shrink-0">
            <div className="sm:hidden">
              <MessKhataLogo size="sm" withBadge={false} />
            </div>
            <div className="hidden sm:block">
              <MessKhataLogo size="md" withBadge />
            </div>
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSwitcher />
            {userSession ? (
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span className="hidden md:inline-flex text-xs font-medium text-[#475467] bg-[#F2F4F7] px-2 py-1 rounded-md border border-[#E4E7EC] max-w-[120px] truncate">
                  {userSession.displayName}
                </span>

                {userSession.role === "founder" ? (
                  <Link
                    href="/admin"
                    className="h-9 px-3 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26] whitespace-nowrap inline-flex items-center gap-1.5 shadow-sm transition-colors select-none"
                  >
                    Admin &rarr;
                  </Link>
                ) : userSession.hasOwnedMess ? (
                  <Link
                    href="/owner/kitchen"
                    className="h-9 px-3 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26] whitespace-nowrap inline-flex items-center gap-1.5 shadow-sm transition-colors select-none"
                  >
                    <span className="hidden sm:inline">Kitchen Dashboard</span>
                    <span className="sm:hidden">Kitchen</span>
                    &rarr;
                  </Link>
                ) : userSession.role === "owner" && !userSession.hasApprovedMembership && !userSession.hasPendingMembership ? (
                  <Link
                    href="/owner/setup"
                    className="h-9 px-3 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26] whitespace-nowrap inline-flex items-center gap-1.5 shadow-sm transition-colors select-none"
                  >
                    <span className="hidden sm:inline">Set Up Mess</span>
                    <span className="sm:hidden">Setup</span>
                    &rarr;
                  </Link>
                ) : userSession.hasApprovedMembership ? (
                  <Link
                    href="/customer/today"
                    className="h-9 px-3 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26] whitespace-nowrap inline-flex items-center gap-1.5 shadow-sm transition-colors select-none"
                  >
                    <span className="hidden sm:inline">Today&apos;s Meal</span>
                    <span className="sm:hidden">Meal</span>
                    &rarr;
                  </Link>
                ) : userSession.hasPendingMembership ? (
                  <Link
                    href="/customer/pending"
                    className="h-9 px-3 text-xs sm:text-sm font-semibold rounded-lg bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89] hover:bg-[#FEF0C7] whitespace-nowrap inline-flex items-center gap-1.5 shadow-sm transition-colors select-none"
                  >
                    <span className="hidden sm:inline">Pending Approval</span>
                    <span className="sm:hidden">Pending</span>
                    &rarr;
                  </Link>
                ) : null}

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="h-9 px-2.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg whitespace-nowrap inline-flex items-center gap-1 transition-colors select-none cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline">{t("signOut")}</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login?role=student"
                className="h-9 px-3 text-xs sm:text-sm font-semibold rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D26] whitespace-nowrap inline-flex items-center gap-1.5 shadow-sm transition-colors select-none"
              >
                {t("signIn")}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col items-center justify-start p-4 sm:p-6 my-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="w-full max-w-md space-y-4 mx-auto">
          <Card elevated className="p-6 sm:p-8 space-y-5">
            <div className="text-center space-y-1.5">
              <Badge variant="emerald" size="sm" dot className="mb-1">
                Student &amp; Diner Onboarding
              </Badge>
              <h1 className="text-xl sm:text-2xl font-black text-[#101828] tracking-tight">
                Find &amp; Join Your Mess
              </h1>
              <p className="text-xs sm:text-sm text-[#475467] leading-relaxed">
                Enter the 6-character mess code provided by your mess owner or printed on the table QR standee.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLookup();
              }}
              className="space-y-4"
            >
              <div>
                <Input
                  label="Mess Code"
                  placeholder="e.g. MK7821"
                  value={messCode}
                  onChange={(e) => {
                    setMessCode(e.target.value.toUpperCase());
                    setSearchError("");
                  }}
                  isMono
                  maxLength={6}
                  leftIcon={<Store className="w-4 h-4 text-[#667085]" />}
                  error={searchError}
                  hint="Ask your mess owner or check the table QR card"
                  required
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSearching}
                className="w-full font-bold"
                leftIcon={<Search className="w-4 h-4" />}
              >
                Find Mess
              </Button>
            </form>

            {foundMess && (
              <div className="p-4 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl space-y-3 animate-in fade-in">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F5132]">
                  <CheckCircle2 className="w-4 h-4 text-[#0F5132]" />
                  <span>Mess Found</span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#101828]">{foundMess.name}</h3>
                  {foundMess.address && (
                    <p className="text-xs text-[#475467] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#0F5132] shrink-0" />
                      {foundMess.address}
                    </p>
                  )}
                </div>
                <Link
                  href={`/join/${foundMess.slug}`}
                  className="w-full inline-flex items-center justify-center font-bold text-xs rounded-lg transition-colors h-11 px-4 gap-2 min-h-[44px] bg-[#0F5132] text-white hover:bg-[#0B3D26] shadow-sm select-none"
                >
                  <span>View Menu &amp; Request Membership</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            <div className="pt-2 border-t border-[#F2F4F7] flex items-center justify-between text-xs text-[#667085]">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F5132]" />
                Zero signup fees for students
              </span>
              <Link href="/" className="text-[#0F5132] font-semibold hover:underline">
                Back to Home
              </Link>
            </div>

            {(!userSession || (!userSession.hasOwnedMess && !userSession.hasApprovedMembership)) && (
              <div className="pt-2.5 border-t border-[#F2F4F7] text-center">
                <Link
                  href="/login?role=owner&redirect=%2Fowner%2Fsetup"
                  className="text-xs font-semibold text-[#0F5132] hover:underline inline-flex items-center gap-1"
                >
                  <span>Are you a Mess Owner? Set up your mess kitchen &rarr;</span>
                </Link>
              </div>
            )}
          </Card>
        </div>

        {/* Public Mess Discovery Section */}
        <div className="w-full pt-2">
          <PublicMessDiscovery
            title="Browse Open Messes"
            subtitle="Find verified mess kitchens in your campus area and send a join request"
            defaultExpanded={true}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 border-t border-[#E4E7EC] bg-white text-center text-xs text-[#667085]">
        &copy; 2026 MessKhata. Built for Indian mess and tiffin services.
      </footer>
    </div>
  );
}

export default function JoinDefaultPage() {
  return (
    <Suspense fallback={<MessJoinSkeleton />}>
      <JoinFinderContent />
    </Suspense>
  );
}
