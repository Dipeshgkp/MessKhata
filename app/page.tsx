import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicDiscoveryMessesAction } from "@/app/actions/customerActions";
import LandingPageClient from "./LandingPageClient";

export const instant = false;

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function Page({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const landingParam = resolvedSearchParams?.landing;
  const isExplicitLanding =
    landingParam === "true" ||
    (Array.isArray(landingParam) && landingParam.includes("true"));

  if (!isExplicitLanding) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const userEmail = (user.email || "").trim().toLowerCase();
      const founderAllowlist = (process.env.FOUNDER_ADMIN_EMAILS || "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
        .concat(["founder@messkhata.in", "admin@messkhata.in", "dpyadav4200@gmail.com"]);

      if (founderAllowlist.includes(userEmail)) {
        redirect("/admin");
      }

      const [profileRes, messesRes, memsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("role, active_role")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("messes")
          .select("id")
          .eq("owner_id", user.id)
          .limit(1),
        supabase
          .from("memberships")
          .select("id, status")
          .eq("customer_id", user.id),
      ]);

      const profileData = profileRes.data as any;
      const profileRole = profileData?.role || profileData?.active_role;
      const ownedMesses = messesRes.data || [];
      const hasOwnedMess = ownedMesses.length > 0;
      const mems = memsRes.data || [];
      const hasApprovedMembership = mems.some(
        (m: any) => m.status === "approved" || m.status === "active"
      );
      const hasPendingMembership = mems.some((m: any) => m.status === "pending");

      // 1. Existing mess owner -> kitchen
      if (hasOwnedMess) {
        redirect("/owner/kitchen");
      }

      // 2. Student with memberships -> student portal
      if (hasApprovedMembership) {
        redirect("/customer/today");
      } else if (hasPendingMembership) {
        redirect("/customer/pending");
      }

      // 3. New owner with 0 messes and 0 student memberships -> setup wizard
      if (profileRole === "owner") {
        redirect("/owner/setup");
      }

      // 4. Default for student without memberships -> join
      redirect("/join");
    }
  }

  const discoveryRes = await getPublicDiscoveryMessesAction();
  const initialMesses = discoveryRes.success && discoveryRes.data ? discoveryRes.data : [];

  return <LandingPageClient initialMesses={initialMesses} />;
}
