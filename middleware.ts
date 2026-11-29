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

    const [profileRes, messesRes, memsRes] = await Promise.all([
      supabase.from("profiles").select("active_role").eq("id", user.id).maybeSingle(),
      supabase.from("messes").select("id").eq("owner_id", user.id).limit(1),
      supabase.from("memberships").select("id, status").eq("customer_id", user.id),
    ]);

    const activeRole = profileRes.data?.active_role;
    const hasOwnedMess = Boolean(messesRes.data && messesRes.data.length > 0);
    const isOwner = activeRole === "owner" || hasOwnedMess;
    const mems = memsRes.data || [];
    const hasApprovedMem = mems.some((m: any) => m.status === "approved" || m.status === "active");
    const hasPendingMem = mems.some((m: any) => m.status === "pending");

    const ownerDestination = hasOwnedMess ? "/owner/kitchen" : "/owner/setup";
    const studentDestination = hasApprovedMem
      ? "/customer/today"
      : hasPendingMem
      ? "/customer/pending"
      : "/join";

    // Logged-in user visiting /login directly -> route to their active dashboard
    if (pathname === "/login") {
      const url = request.nextUrl.clone();
      if (isOwner) {
        url.pathname = ownerDestination;
        return NextResponse.redirect(url);
      } else {
        url.pathname = studentDestination;
        return NextResponse.redirect(url);
      }
    }

    // Direct /owner access
    if (pathname === "/owner") {
      const url = request.nextUrl.clone();
      if (isOwner) {
        url.pathname = ownerDestination;
        return NextResponse.redirect(url);
      } else {
        url.pathname = studentDestination;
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

      if (isOwner) {
        url.pathname = ownerDestination;
        return NextResponse.redirect(url);
      } else {
        url.pathname = studentDestination;
        return NextResponse.redirect(url);
      }
    }

    // Student accounts cannot access any /owner/* routes
    if (pathname.startsWith("/owner") && !isOwner) {
      const url = request.nextUrl.clone();
      url.pathname = studentDestination;
      return NextResponse.redirect(url);
    }

    // Owner accounts cannot access any /customer/* routes
    if (pathname.startsWith("/customer") && isOwner) {
      const url = request.nextUrl.clone();
      url.pathname = ownerDestination;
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
