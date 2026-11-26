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
  const targetRole = role === "owner" ? "owner" : "customer";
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
      if (!profile.full_name && googleName) {
        await (supabase.from("profiles") as any)
          .update({ full_name: googleName })
          .eq("id", user.id);
        if (userProfile) {
          userProfile.full_name = googleName;
        }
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

  if (safeNext && isSafeNext) {
    redirectPath = safeNext;
  } else if (!userProfile?.full_name || !userProfile?.phone) {
    // Incomplete profile for first-time Google user -> go to onboarding
    const roleQuery = role ? `?role=${encodeURIComponent(role)}` : (targetRole === "owner" ? "?role=owner" : "?role=student");
    redirectPath = `/onboarding/profile${roleQuery}`;
  } else if (userProfile.active_role === "owner") {
    redirectPath = "/owner/kitchen";
  } else {
    redirectPath = "/customer/today";
  }

  const finalResponse = NextResponse.redirect(new URL(redirectPath, origin));

  // Apply all session cookies directly to the redirect response
  cookieStore.forEach(({ value, options }, name) => {
    finalResponse.cookies.set(name, value, options);
  });

  return finalResponse;
}
