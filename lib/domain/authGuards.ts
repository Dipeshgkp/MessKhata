import { SupabaseClient } from "@supabase/supabase-js";

export interface CustomerAuthContext {
  user: any;
  profile: {
    fullName: string;
    phone: string;
    email: string;
  };
  activeMembership: {
    id: string;
    messId: string;
    status: string;
    messName: string;
    messCode: string;
  };
  allMemberships: any[];
}

export interface OwnerAuthContext {
  user: any;
  profile: {
    fullName: string;
    phone: string;
    email: string;
  };
  activeMess: {
    id: string;
    name: string;
    joinCode: string;
    slug?: string;
  };
  allMesses: any[];
}

/**
 * Resolves customer authentication and active membership.
 * - Redirects unauthenticated users to /login.
 * - Redirects users with 0 memberships to /join.
 * - Redirects users with only pending memberships to /customer/pending.
 * - Returns context only when at least one approved membership exists.
 */
export async function resolveCustomerMembership(
  supabase: SupabaseClient<any>,
  router: { replace: (url: string) => void; push: (url: string) => void }
): Promise<CustomerAuthContext | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/login");
      return null;
    }

    // Load profile row from public.profiles
    const { data: profileRow }: any = await supabase
      .from("profiles")
      .select("full_name, phone, active_role")
      .eq("id", user.id)
      .maybeSingle();

    const { data: ownedMesses } = await supabase
      .from("messes")
      .select("id")
      .eq("owner_id", user.id)
      .limit(1);

    const hasOwnedMess = Boolean(ownedMesses && ownedMesses.length > 0);

    // Query memberships
    const { data: mems }: any = await supabase
      .from("memberships")
      .select("id, mess_id, status, messes (id, name, join_code)")
      .eq("customer_id", user.id);

    const hasMemberships = Boolean(mems && mems.length > 0);

    if (hasOwnedMess) {
      router.replace("/owner/kitchen");
      return null;
    }

    if (profileRow?.active_role === "owner" && !hasMemberships) {
      router.replace("/owner/setup");
      return null;
    }

    const profile = {
      fullName: profileRow?.full_name || user.email?.split("@")[0] || "Student",
      phone: profileRow?.phone || "",
      email: user.email || "",
    };

    if (!mems || mems.length === 0) {
      router.replace("/join");
      return null;
    }

    const approvedMem = mems.find((m: any) => m.status === "approved" || m.status === "active");
    if (!approvedMem) {
      if (mems.some((m: any) => m.status === "pending")) {
        router.replace("/customer/pending");
      } else {
        router.replace("/join");
      }
      return null;
    }

    const messData = (approvedMem as any).messes;
    return {
      user,
      profile,
      activeMembership: {
        id: approvedMem.id,
        messId: approvedMem.mess_id,
        status: approvedMem.status,
        messName: messData?.name || "My Mess",
        messCode: messData?.join_code || "",
      },
      allMemberships: mems,
    };
  } catch (err) {
    console.error("resolveCustomerMembership exception:", err);
    return null;
  }
}

/**
 * Resolves owner authentication and active mess.
 * - Redirects unauthenticated owners to /login.
 * - Redirects owners with 0 messes to /owner/setup.
 * - Returns active mess and owner profile.
 */
export async function resolveOwnerMess(
  supabase: SupabaseClient<any>,
  router: { replace: (url: string) => void; push: (url: string) => void }
): Promise<OwnerAuthContext | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/login");
      return null;
    }

    // Load profile row from public.profiles
    const { data: profileRow }: any = await supabase
      .from("profiles")
      .select("full_name, phone, active_role")
      .eq("id", user.id)
      .maybeSingle();

    // Query messes owned by authenticated owner
    const { data: messes }: any = await supabase
      .from("messes")
      .select("id, name, join_code, slug, address, phone")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });

    const hasOwnedMess = Boolean(messes && messes.length > 0);

    // Only redirect to student flows if user owns 0 messes AND their profile role is student/customer
    if (!hasOwnedMess && (profileRow?.active_role === "customer" || profileRow?.active_role === "student")) {
      const { data: mems }: any = await supabase
        .from("memberships")
        .select("id, status")
        .eq("customer_id", user.id);
      const hasApproved = mems?.some((m: any) => m.status === "approved" || m.status === "active");
      const hasPending = mems?.some((m: any) => m.status === "pending");
      if (hasApproved) {
        router.replace("/customer/today");
      } else if (hasPending) {
        router.replace("/customer/pending");
      } else {
        router.replace("/join");
      }
      return null;
    }

    const profile = {
      fullName: profileRow?.full_name || user.email?.split("@")[0] || "Mess Owner",
      phone: profileRow?.phone || "",
      email: user.email || "",
    };

    if (!messes || messes.length === 0) {
      router.replace("/owner/setup");
      return null;
    }

    let selectedMess = messes[0];
    if (typeof window !== "undefined") {
      const cachedId = localStorage.getItem("messkhata_active_owner_mess_id");
      if (cachedId) {
        const found = messes.find((m: any) => m.id === cachedId);
        if (found) selectedMess = found;
      }
      localStorage.setItem("messkhata_active_owner_mess_id", selectedMess.id);
      localStorage.setItem("messkhata_active_owner_mess_name", selectedMess.name);
      localStorage.setItem("messkhata_active_owner_user_name", profile.fullName);
    }

    return {
      user,
      profile,
      activeMess: {
        id: selectedMess.id,
        name: selectedMess.name,
        joinCode: selectedMess.join_code,
        slug: selectedMess.slug,
      },
      allMesses: messes,
    };
  } catch (err) {
    console.error("resolveOwnerMess exception:", err);
    return null;
  }
}
