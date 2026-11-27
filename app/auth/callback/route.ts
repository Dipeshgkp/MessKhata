import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const role = requestUrl.searchParams.get("role"); // "student" | "owner"
  const next = requestUrl.searchParams.get("next") || requestUrl.searchParams.get("redirect");
  const error = requestUrl.searchParams.get("error");
  const origin = requestUrl.origin;

  if (error || !code) {
    const errorMsg = requestUrl.searchParams.get("error_description") || "google_auth_failed";
    console.warn("OAuth callback error received:", error, errorMsg);
    return NextResponse.redirect(`${origin}/login?error=google_auth_failed`);
  }

  // Store cookies set during auth exchange to apply directly on the final redirect
  const cookieStore = new Map<string, { value: string; options: any }>();

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dummy-messkhata.supabase.co";
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "dummy-anon-key";

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          cookieStore.set(name, { value, options });
        });
      },
    },
  });

  const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError || !data?.user) {
    console.error("Code exchange failed:", exchangeError);
    return NextResponse.redirect(`${origin}/login?error=google_auth_failed`);
  }

  const user = data.user;
  const isOwnerIntent = role === "owner";
  const targetRole = isOwnerIntent ? "owner" : "customer";
  const googleName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    null;

  // Ensure profile exists in public.profiles with pre-populated metadata
  let userProfile: { full_name?: string | null; phone?: string | null; active_role?: string | null } | null = null;

  try {
    const { data: profile } = await (supabase.from("profiles") as any)
      .select("id, full_name, phone, active_role")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile) {
      const { data: newProfile } = await (supabase.from("profiles") as any)
        .insert({
          id: user.id,
          full_name: googleName,
          active_role: targetRole,
        })
        .select()
        .single();
      userProfile = newProfile;
    } else {
      userProfile = profile;
      const updatePayload: Record<string, any> = {};
      if (!profile.full_name && googleName) {
        updatePayload.full_name = googleName;
      }
      // Explicitly lock role if owner requested
      if (isOwnerIntent && profile.active_role !== "owner") {
        updatePayload.active_role = "owner";
      } else if (role === "student" && profile.active_role === "owner") {
        // If user explicitly signed in via student portal, set role to customer
        updatePayload.active_role = "customer";
      }

      if (Object.keys(updatePayload).length > 0) {
        await (supabase.from("profiles") as any)
          .update(updatePayload)
          .eq("id", user.id);
        userProfile = { ...userProfile, ...updatePayload };
      }
    }
  } catch (err) {
    console.warn("Profile sync error in auth callback:", err);
  }

  // Determine redirect URL
  let redirectPath: string;

  let safeNext = next;
  try {
    if (safeNext) safeNext = decodeURIComponent(safeNext);
  } catch {
    safeNext = null;
  }

  const isSafeNext =
    safeNext &&
    safeNext.startsWith("/") &&
    !safeNext.startsWith("//") &&
    !safeNext.startsWith("/\\") &&
    !safeNext.toLowerCase().includes("http:") &&
    !safeNext.toLowerCase().includes("https:") &&
    !safeNext.toLowerCase().includes("javascript:") &&
    !safeNext.toLowerCase().includes("data:");

  const isProfileIncomplete = !userProfile?.full_name || !userProfile?.phone;

  if (isProfileIncomplete) {
    const roleQuery = isOwnerIntent ? "?role=owner" : "?role=student";
    redirectPath = `/onboarding/profile${roleQuery}`;
  } else if (isOwnerIntent || userProfile?.active_role === "owner") {
    // Check if owner already has a mess
    const { data: ownedMesses } = await (supabase.from("messes") as any)
      .select("id")
      .eq("owner_id", user.id)
      .limit(1);

    const hasMess = ownedMesses && ownedMesses.length > 0;
    if (hasMess) {
      // Returning owner with active mess -> always route to /owner/kitchen,
      // ignoring any stale ?redirect=/owner/setup unless user requested specific subpage like /owner/members
      if (
        safeNext &&
        isSafeNext &&
        safeNext.startsWith("/owner") &&
        safeNext !== "/owner/setup" &&
        !safeNext.startsWith("/owner/setup?")
      ) {
        redirectPath = safeNext;
      } else {
        redirectPath = "/owner/kitchen";
      }
    } else {
      // New owner with 0 registered messes -> initial setup wizard
      redirectPath = "/owner/setup";
    }
  } else {
    // Student flow: check memberships to prevent /join <-> /customer/today loop
    const { data: mems } = await (supabase.from("memberships") as any)
      .select("id, status")
      .eq("customer_id", user.id);

    const approvedMem = mems?.find((m: any) => m.status === "approved");
    const pendingMem = mems?.find((m: any) => m.status === "pending");

    if (safeNext && isSafeNext && (safeNext.startsWith("/customer") || safeNext.startsWith("/join"))) {
      redirectPath = safeNext;
    } else if (approvedMem) {
      redirectPath = "/customer/today";
    } else if (pendingMem) {
      redirectPath = "/customer/pending";
    } else {
      redirectPath = "/join";
    }
  }

  const finalResponse = NextResponse.redirect(new URL(redirectPath, origin));

  // Apply all session cookies directly to the redirect response
  cookieStore.forEach(({ value, options }, name) => {
    finalResponse.cookies.set(name, value, options);
  });

  return finalResponse;
}
