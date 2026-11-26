import { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_DEMO_MESS_ID = "";

/**
 * Dynamically resolves the active mess ID for the logged in owner.
 * Strict multi-tenant isolation: only matches messes where owner_id = user.id.
 * If 0 messes exist for the owner, returns empty string.
 */
export async function getActiveOwnerMessId(supabase: SupabaseClient<any>): Promise<string> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) {
      return "";
    }

    const { data: messes } = await supabase
      .from("messes")
      .select("id")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });

    if (!messes || messes.length === 0) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("messkhata_active_owner_mess_id");
      }
      return "";
    }

    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("messkhata_active_owner_mess_id");
      if (cached && messes.some((m) => m.id === cached)) {
        return cached;
      }
      localStorage.setItem("messkhata_active_owner_mess_id", messes[0].id);
    }

    return messes[0].id;
  } catch (err) {
    console.warn("getActiveOwnerMessId exception:", err);
    return "";
  }
}
