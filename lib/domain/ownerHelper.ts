import { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_DEMO_MESS_ID = "a1111111-1111-1111-1111-111111111111";

/**
 * Dynamically resolves the active mess ID for the logged in owner.
 * Priority:
 * 1. Explicit localStorage selection ("messkhata_active_owner_mess_id")
 * 2. Authenticated user's owned mess in public.messes
 * 3. Fallback to demo mess seed ID
 */
export async function getActiveOwnerMessId(supabase: SupabaseClient<any>): Promise<string> {
  if (typeof window !== "undefined") {
    const cached = localStorage.getItem("messkhata_active_owner_mess_id");
    if (cached && cached !== "undefined" && cached !== "null" && cached.length > 5) {
      return cached;
    }
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) {
      const { data: mess } = await supabase
        .from("messes")
        .select("id")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (mess?.id) {
        if (typeof window !== "undefined") {
          localStorage.setItem("messkhata_active_owner_mess_id", mess.id);
        }
        return mess.id;
      }
    }
  } catch (err) {
    console.error("Error resolving active owner mess ID:", err);
  }

  return DEFAULT_DEMO_MESS_ID;
}
