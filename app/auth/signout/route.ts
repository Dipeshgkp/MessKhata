import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

async function handleSignOut(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const cookiesToSetLater: Array<{ name: string; value: string; options: any }> = [];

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
        cookiesToSet.forEach((c) => cookiesToSetLater.push(c));
      },
    },
  });

  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.warn("Sign out exception:", err);
  }

  const response = NextResponse.redirect(`${origin}/login`, {
    status: 303,
  });

  cookiesToSetLater.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  // Explicitly clear standard Supabase auth cookies
  const allCookies = request.cookies.getAll();
  allCookies.forEach((c) => {
    if (c.name.includes("-auth-token") || c.name.startsWith("sb-")) {
      response.cookies.delete(c.name);
    }
  });

  return response;
}

export async function POST(request: NextRequest) {
  return handleSignOut(request);
}

export async function GET(request: NextRequest) {
  return handleSignOut(request);
}
