import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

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
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh session if needed
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Protected route patterns
  const isProtectedRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/owner") ||
    pathname.startsWith("/customer") ||
    pathname.startsWith("/onboarding");

  // In development, if NEXT_PUBLIC_ENABLE_DEMO_PERSONAS is explicitly true, allow testing bypass
  const allowDemoBypass =
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS === "true";

  if (isProtectedRoute && !user && !allowDemoBypass) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  // Strict role isolation for authenticated sessions
  if (user) {
    const userEmail = (user.email || "").trim().toLowerCase();
    const founderAllowlist = (process.env.FOUNDER_ADMIN_EMAILS || "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
      .concat(["founder@messkhata.in", "admin@messkhata.in"]);

    const isFounder = founderAllowlist.includes(userEmail);

    // Founder Admin is cleanly scoped to /admin/* and cannot leak into owner or student flows
    if (isFounder && (pathname.startsWith("/owner") || pathname.startsWith("/customer"))) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("active_role")
      .eq("id", user.id)
      .maybeSingle();

    const activeRole = profile?.active_role;

    // Logged-in user visiting /login directly -> route to their active dashboard
    if (pathname === "/login") {
      const url = request.nextUrl.clone();
      if (activeRole === "owner") {
        url.pathname = "/owner/kitchen";
        return NextResponse.redirect(url);
      } else if (activeRole === "customer" || activeRole === "student") {
        url.pathname = "/customer/today";
        return NextResponse.redirect(url);
      }
    }

    // Logged-in user visiting root "/" directly without ?landing=true -> auto-redirect
    if (pathname === "/" && request.nextUrl.searchParams.get("landing") !== "true") {
      const url = request.nextUrl.clone();
      if (isFounder) {
        url.pathname = "/admin";
        return NextResponse.redirect(url);
      }

      const { data: ownedMesses } = await supabase
        .from("messes")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1);

      const hasOwnedMess = Boolean(ownedMesses && ownedMesses.length > 0);
      const isOwner = activeRole === "owner" || hasOwnedMess;

      if (isOwner) {
        url.pathname = hasOwnedMess ? "/owner/kitchen" : "/owner/setup";
        return NextResponse.redirect(url);
      } else if (activeRole === "customer" || activeRole === "student") {
        url.pathname = "/customer/today";
        return NextResponse.redirect(url);
      }
    }

    // Student accounts cannot access any /owner/* routes
    if (pathname.startsWith("/owner") && (activeRole === "customer" || activeRole === "student")) {
      const url = request.nextUrl.clone();
      url.pathname = "/customer/today";
      return NextResponse.redirect(url);
    }

    // Owner accounts cannot access any /customer/* routes
    if (pathname.startsWith("/customer") && activeRole === "owner") {
      const url = request.nextUrl.clone();
      url.pathname = "/owner/kitchen";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for static files:
     * - _next/static, _next/image, favicon.ico, and common image extensions
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
