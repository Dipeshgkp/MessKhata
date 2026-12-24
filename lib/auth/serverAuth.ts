import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AuthCheckFailure {
  ok: false;
  status: 400 | 401 | 403 | 404;
  message: string;
}

export interface AuthUserSuccess {
  ok: true;
  userId: string;
  email?: string;
}

export interface MessOwnerSuccess extends AuthUserSuccess {
  messId: string;
}

export interface MembershipAccessSuccess extends AuthUserSuccess {
  membershipId: string;
  messId: string;
  customerId: string;
  ownerId: string;
}

export interface MealEntryAccessSuccess extends AuthUserSuccess {
  mealEntryId: string;
  messId: string;
  membershipId: string | null;
  customerId: string | null;
  ownerId: string;
}

export interface AuthDeps {
  getSessionUser: () => Promise<{ id: string; email?: string | null } | null>;
  getMessById: (messId: string) => Promise<{ id: string; owner_id: string } | null>;
  getMembershipById: (membershipId: string) => Promise<{
    id: string;
    mess_id: string;
    customer_id: string;
    owner_id: string | null;
  } | null>;
  getMealEntryById: (mealEntryId: string) => Promise<{
    id: string;
    mess_id: string;
    membership_id: string | null;
    customer_id: string | null;
    owner_id: string | null;
  } | null>;
  getNotificationById: (notificationId: string) => Promise<{
    id: string;
    user_id: string;
  } | null>;
}

function getDefaultAuthDeps(): AuthDeps {
  return {
    async getSessionUser() {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      return { id: user.id, email: user.email };
    },
    async getMessById(messId: string) {
      const admin = createAdminClient();
      const { data } = await admin
        .from("messes")
        .select("id, owner_id")
        .eq("id", messId)
        .maybeSingle();
      return (data as { id: string; owner_id: string } | null) || null;
    },
    async getMembershipById(membershipId: string) {
      const admin = createAdminClient();
      const { data } = await admin
        .from("memberships")
        .select("id, mess_id, customer_id, messes!inner(owner_id)")
        .eq("id", membershipId)
        .maybeSingle();
      const row = data as {
        id: string;
        mess_id: string;
        customer_id: string;
        messes?: { owner_id?: string | null } | null;
      } | null;
      if (!row) return null;
      return {
        id: row.id,
        mess_id: row.mess_id,
        customer_id: row.customer_id,
        owner_id: row.messes?.owner_id ?? null,
      };
    },
    async getMealEntryById(mealEntryId: string) {
      const admin = createAdminClient();
      const { data } = await admin
        .from("meal_entries")
        .select("id, mess_id, membership_id, messes!inner(owner_id), memberships(customer_id)")
        .eq("id", mealEntryId)
        .maybeSingle();
      const row = data as {
        id: string;
        mess_id: string;
        membership_id?: string | null;
        messes?: { owner_id?: string | null } | null;
        memberships?: { customer_id?: string | null } | null;
      } | null;
      if (!row) return null;
      return {
        id: row.id,
        mess_id: row.mess_id,
        membership_id: row.membership_id ?? null,
        customer_id: row.memberships?.customer_id ?? null,
        owner_id: row.messes?.owner_id ?? null,
      };
    },
    async getNotificationById(notificationId: string) {
      const admin = createAdminClient();
      const { data } = await admin
        .from("notifications")
        .select("id, user_id")
        .eq("id", notificationId)
        .maybeSingle();
      return (data as { id: string; user_id: string } | null) || null;
    },
  };
}

export async function requireAuthenticatedUser(
  deps: AuthDeps = getDefaultAuthDeps()
): Promise<AuthUserSuccess | AuthCheckFailure> {
  const user = await deps.getSessionUser();
  if (!user || !user.id) {
    return {
      ok: false,
      status: 401,
      message: "Authentication required. Please sign in again.",
    };
  }
  return {
    ok: true,
    userId: user.id,
    email: user.email || undefined,
  };
}

export async function requireMessOwner(
  messId: string,
  deps: AuthDeps = getDefaultAuthDeps()
): Promise<MessOwnerSuccess | AuthCheckFailure> {
  if (!messId || !UUID_REGEX.test(messId)) {
    return { ok: false, status: 400, message: "Invalid mess identifier." };
  }

  const auth = await requireAuthenticatedUser(deps);
  if (!auth.ok) return auth;

  const mess = await deps.getMessById(messId);
  if (!mess) {
    return { ok: false, status: 404, message: "Mess not found." };
  }

  if (mess.owner_id !== auth.userId) {
    return {
      ok: false,
      status: 403,
      message: "Forbidden: You do not own this mess.",
    };
  }

  return { ...auth, messId: mess.id };
}

export async function requireMembershipAccess(
  membershipId: string,
  actor: "owner" | "student" | "either",
  deps: AuthDeps = getDefaultAuthDeps()
): Promise<MembershipAccessSuccess | AuthCheckFailure> {
  if (!membershipId || !UUID_REGEX.test(membershipId)) {
    return { ok: false, status: 400, message: "Invalid membership identifier." };
  }

  const auth = await requireAuthenticatedUser(deps);
  if (!auth.ok) return auth;

  const membership = await deps.getMembershipById(membershipId);
  if (!membership || !membership.owner_id) {
    return { ok: false, status: 404, message: "Membership record not found." };
  }

  const isOwner = membership.owner_id === auth.userId;
  const isStudent = membership.customer_id === auth.userId;

  const allowed =
    (actor === "owner" && isOwner) ||
    (actor === "student" && isStudent) ||
    (actor === "either" && (isOwner || isStudent));

  if (!allowed) {
    return {
      ok: false,
      status: 403,
      message: "Forbidden: You do not have permission for this membership.",
    };
  }

  return {
    ...auth,
    membershipId: membership.id,
    messId: membership.mess_id,
    customerId: membership.customer_id,
    ownerId: membership.owner_id,
  };
}

export async function requireMealEntryAccess(
  mealEntryId: string,
  actor: "owner" | "student" | "either",
  deps: AuthDeps = getDefaultAuthDeps()
): Promise<MealEntryAccessSuccess | AuthCheckFailure> {
  if (!mealEntryId || !UUID_REGEX.test(mealEntryId)) {
    return { ok: false, status: 400, message: "Invalid meal entry identifier." };
  }

  const auth = await requireAuthenticatedUser(deps);
  if (!auth.ok) return auth;

  const entry = await deps.getMealEntryById(mealEntryId);
  if (!entry || !entry.owner_id) {
    return { ok: false, status: 404, message: "Meal entry not found." };
  }

  const isOwner = entry.owner_id === auth.userId;
  const isStudent = Boolean(entry.customer_id && entry.customer_id === auth.userId);

  const allowed =
    (actor === "owner" && isOwner) ||
    (actor === "student" && isStudent) ||
    (actor === "either" && (isOwner || isStudent));

  if (!allowed) {
    return {
      ok: false,
      status: 403,
      message: "Forbidden: You do not have permission for this meal entry.",
    };
  }

  return {
    ...auth,
    mealEntryId: entry.id,
    messId: entry.mess_id,
    membershipId: entry.membership_id,
    customerId: entry.customer_id,
    ownerId: entry.owner_id,
  };
}

export async function requireNotificationOwner(
  notificationId: string,
  deps: AuthDeps = getDefaultAuthDeps()
): Promise<AuthUserSuccess | AuthCheckFailure> {
  if (!notificationId || !UUID_REGEX.test(notificationId)) {
    return { ok: false, status: 400, message: "Invalid notification identifier." };
  }

  const auth = await requireAuthenticatedUser(deps);
  if (!auth.ok) return auth;

  const notif = await deps.getNotificationById(notificationId);
  if (!notif) {
    return { ok: false, status: 404, message: "Notification not found." };
  }

  if (notif.user_id !== auth.userId) {
    return {
      ok: false,
      status: 403,
      message: "Forbidden: You cannot modify another user's notification.",
    };
  }

  return auth;
}
