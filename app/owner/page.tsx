import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const instant = false;

export default async function OwnerRootPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?role=owner");
  }

  const userEmail = (user.email || "").trim().toLowerCase();
  const founderAllowlist = (process.env.FOUNDER_ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const [profileRes, messesRes, memsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("role, active_role, is_super_admin")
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

  if ((profileRes.data as any)?.is_super_admin || founderAllowlist.includes(userEmail)) {
    redirect("/admin");
  }

  const profileData = profileRes.data as any;
  const activeRole = profileData?.active_role || profileData?.role;
  const ownedMesses = messesRes.data || [];
  const hasOwnedMess = ownedMesses.length > 0;
  const mems = memsRes.data || [];
  const hasApprovedMembership = mems.some(
    (m: any) => m.status === "approved" || m.status === "active"
  );
  const hasPendingMembership = mems.some((m: any) => m.status === "pending");

  if (hasOwnedMess) {
    redirect("/owner/kitchen");
  }

  if (hasApprovedMembership) {
    redirect("/customer/today");
  } else if (hasPendingMembership) {
    redirect("/customer/pending");
  } else if (activeRole === "owner") {
    redirect("/owner/setup");
  } else {
    redirect("/join");
  }
}
