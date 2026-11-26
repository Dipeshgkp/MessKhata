import { redirect, notFound } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface FounderAdminUser {
  id: string;
  email: string;
  fullName?: string;
  isSuperAdmin: boolean;
}

/**
 * Server-side guard for the Founder Super Admin panel.
 * - Authenticates the current user via @supabase/ssr.
 * - If unauthenticated, redirects to `/login?redirect=/admin`.
 * - If authenticated as a regular student or owner, immediately returns notFound() (404)
 *   so `/admin` remains completely invisible to unauthorized users.
 * - Verifies email against FOUNDER_ADMIN_EMAILS (or profiles.is_super_admin).
 */
export async function requireFounderAdmin(currentPath = "/admin"): Promise<FounderAdminUser> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 1. If unauthenticated, redirect to login
  if (!user || !user.email) {
    redirect(`/login?redirect=${encodeURIComponent(currentPath)}`);
  }

  const userEmail = user.email.trim().toLowerCase();
  const allowlist = (process.env.FOUNDER_ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  // If in local development and enable_demo_personas is true, allow default founder emails
  if (process.env.NODE_ENV !== "production") {
    if (!allowlist.includes("founder@messkhata.in")) allowlist.push("founder@messkhata.in");
    if (!allowlist.includes("admin@messkhata.in")) allowlist.push("admin@messkhata.in");
    if (process.env.SUPPORT_FORWARD_EMAIL && !allowlist.includes(process.env.SUPPORT_FORWARD_EMAIL.toLowerCase())) {
      allowlist.push(process.env.SUPPORT_FORWARD_EMAIL.toLowerCase());
    }
  }

  let isFounder = allowlist.includes(userEmail);

  // 2. Check profiles.is_super_admin fallback if not on allowlist
  if (!isFounder) {
    try {
      const admin = createAdminClient();
      const { data: profile } = await admin
        .from("profiles")
        .select("is_super_admin, full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.is_super_admin) {
        isFounder = true;
      }
    } catch (err) {
      console.warn("requireFounderAdmin profile check notice:", err);
    }
  }

  // 3. If authenticated but not founder, return 404 (completely invisible)
  if (!isFounder) {
    notFound();
  }

  return {
    id: user.id,
    email: userEmail,
    fullName: user.user_metadata?.full_name || "Founder Admin",
    isSuperAdmin: true,
  };
}
