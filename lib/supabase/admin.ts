import { createClient } from "@supabase/supabase-js";

/**
 * Service Role Admin client for server-side maintenance, cron jobs,
 * and operations requiring elevated permissions.
 */
export function createAdminClient(): any {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dummy-messkhata.supabase.co";
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "dummy-service-role-key";

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
