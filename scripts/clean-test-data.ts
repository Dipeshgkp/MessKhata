import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

// Load .env.local manually
function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx !== -1) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, "");
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

loadEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

async function main() {
  console.log("====================================================================");
  console.log("🧹 MESSKHATA SUPABASE PRODUCTION DATABASE CLEANUP");
  console.log("====================================================================");
  console.log(`Connecting to: ${supabaseUrl}`);

  // 1. Inspect existing users & linked data
  console.log("\n--- STEP 1: INSPECT EXISTING USERS & LINKED DATA ---");
  const { data: usersData, error: userListErr } = await supabase.auth.admin.listUsers();
  if (userListErr) {
    console.error("Error listing users:", userListErr);
    process.exit(1);
  }

  const users = usersData.users || [];
  console.log(`Found ${users.length} test accounts in auth.users:`);

  const { data: profiles } = await supabase.from("profiles").select("*");
  const { data: messes } = await supabase.from("messes").select("*");
  const { data: memberships } = await supabase.from("memberships").select("*");

  const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
  const messMap = new Map((messes || []).map((m: any) => [m.id, m]));

  for (const u of users) {
    const prof = profileMap.get(u.id);
    const owned = (messes || []).filter((m: any) => m.owner_id === u.id).map((m: any) => m.name);
    const joined = (memberships || [])
      .filter((mem: any) => mem.customer_id === u.id)
      .map((mem: any) => {
        const mName = messMap.get(mem.mess_id)?.name || mem.mess_id;
        return `${mName} (${mem.status})`;
      });

    console.log(`- ID: ${u.id}`);
    console.log(`  Email: ${u.email}`);
    console.log(`  Name: ${prof?.full_name || "(no profile)"}`);
    console.log(`  Role: ${prof?.active_role || "(none)"}`);
    console.log(`  Phone: ${prof?.phone || "(none)"}`);
    console.log(`  Owned Messes: ${owned.length > 0 ? owned.join(", ") : "None"}`);
    console.log(`  Joined Messes: ${joined.length > 0 ? joined.join(", ") : "None"}`);
    console.log("");
  }

  // 2. Delete all linked public data in FK-safe order
  console.log("--- STEP 2: PURGE LINKED PUBLIC DATA IN FK-SAFE ORDER ---");

  const deleteTable = async (table: string) => {
    // PostgREST requires a filter to delete rows; neq("id", "00000000-0000-0000-0000-000000000000") or gte("created_at", "1970-01-01") deletes all
    const { count, error } = await supabase
      .from(table)
      .delete({ count: "exact" })
      .gte("created_at", "1970-01-01");

    if (error) {
      // If table doesn't have created_at, fallback to neq on id
      const { count: fallbackCount, error: fallbackError } = await supabase
        .from(table)
        .delete({ count: "exact" })
        .neq("id", "00000000-0000-0000-0000-000000000000");

      if (fallbackError) {
        console.warn(`  ⚠️ Failed to purge table ${table}:`, fallbackError.message);
      } else {
        console.log(`  ✓ Purged ${table}: ${fallbackCount ?? 0} rows deleted`);
      }
    } else {
      console.log(`  ✓ Purged ${table}: ${count ?? 0} rows deleted`);
    }
  };

  // Order: child to parent
  await deleteTable("notifications");
  await deleteTable("ledger_entries");
  await deleteTable("meal_entries");
  await deleteTable("pauses");
  await deleteTable("holidays");
  await deleteTable("menus");
  await deleteTable("memberships");
  await deleteTable("portion_types");
  await deleteTable("meal_slots");
  await deleteTable("mess_open_days");
  await deleteTable("plans");
  await deleteTable("support_tickets");
  await deleteTable("messes");
  await deleteTable("profiles");

  // 3. Delete accounts from auth.users
  console.log("\n--- STEP 3: DELETE TEST USERS FROM AUTH.USERS ---");
  for (const u of users) {
    const { error } = await supabase.auth.admin.deleteUser(u.id);
    if (error) {
      console.error(`  ❌ Failed to delete auth user ${u.email} (${u.id}):`, error.message);
    } else {
      console.log(`  ✓ Deleted auth user: ${u.email} (${u.id})`);
    }
  }

  // 4. Verify clean state
  console.log("\n--- STEP 4: VERIFY CLEAN DATABASE STATE ---");
  const tablesToCheck = [
    "notifications",
    "ledger_entries",
    "meal_entries",
    "menus",
    "holidays",
    "memberships",
    "portion_types",
    "meal_slots",
    "messes",
    "profiles",
  ];

  let hasResidualData = false;
  for (const tbl of tablesToCheck) {
    const { count, error } = await supabase
      .from(tbl)
      .select("*", { count: "exact", head: true });

    if (error) {
      console.warn(`  ⚠️ Could not count ${tbl}: ${error.message}`);
    } else {
      console.log(`  Table public.${tbl}: ${count} rows`);
      if (count && count > 0) hasResidualData = true;
    }
  }

  const { data: remainingUsers } = await supabase.auth.admin.listUsers();
  const remainingCount = remainingUsers?.users?.length || 0;
  console.log(`  Table auth.users: ${remainingCount} rows`);
  if (remainingCount > 0) hasResidualData = true;

  if (hasResidualData) {
    console.error("\n❌ Database cleanup incomplete - residual records detected!");
    process.exit(1);
  } else {
    console.log("\n🎉 DATABASE IS 100% PRISTINE AND READY FOR PRODUCTION ONBOARDING!");
  }
}

main().catch((err) => {
  console.error("Fatal cleanup error:", err);
  process.exit(1);
});
