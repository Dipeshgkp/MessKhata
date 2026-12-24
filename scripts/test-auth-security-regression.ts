import assert from "assert";
import {
  AuthDeps,
  requireAuthenticatedUser,
  requireMessOwner,
  requireMembershipAccess,
  requireMealEntryAccess,
  requireNotificationOwner,
} from "../lib/auth/serverAuth";

const OWNER_A = "11111111-1111-4111-8111-111111111111";
const OWNER_B = "22222222-2222-4222-8222-222222222222";
const STUDENT_A = "33333333-3333-4333-8333-333333333333";
const STUDENT_B = "44444444-4444-4444-8444-444444444444";

const MESS_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const MEM_A = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ENTRY_A = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const NOTIF_A = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

function makeMockDeps(sessionUserId: string | null): AuthDeps {
  return {
    async getSessionUser() {
      return sessionUserId ? { id: sessionUserId, email: "user@example.com" } : null;
    },
    async getMessById(messId: string) {
      if (messId === MESS_A) return { id: MESS_A, owner_id: OWNER_A };
      return null;
    },
    async getMembershipById(membershipId: string) {
      if (membershipId === MEM_A) {
        return { id: MEM_A, mess_id: MESS_A, customer_id: STUDENT_A, owner_id: OWNER_A };
      }
      return null;
    },
    async getMealEntryById(mealEntryId: string) {
      if (mealEntryId === ENTRY_A) {
        return {
          id: ENTRY_A,
          mess_id: MESS_A,
          membership_id: MEM_A,
          customer_id: STUDENT_A,
          owner_id: OWNER_A,
        };
      }
      return null;
    },
    async getNotificationById(notificationId: string) {
      if (notificationId === NOTIF_A) {
        return { id: NOTIF_A, user_id: STUDENT_A };
      }
      return null;
    },
  };
}

async function runTests() {
  console.log("=== Running Auth & Tenant Isolation Security Regression Tests ===");

  // 1. Unauthenticated requests -> 401
  const unauthDeps = makeMockDeps(null);
  const r1 = await requireAuthenticatedUser(unauthDeps);
  assert.strictEqual(r1.ok, false);
  if (!r1.ok) assert.strictEqual(r1.status, 401);

  const r2 = await requireMessOwner(MESS_A, unauthDeps);
  assert.strictEqual(r2.ok, false);
  if (!r2.ok) assert.strictEqual(r2.status, 401);

  const r3 = await requireMembershipAccess(MEM_A, "student", unauthDeps);
  assert.strictEqual(r3.ok, false);
  if (!r3.ok) assert.strictEqual(r3.status, 401);

  const r4 = await requireNotificationOwner(NOTIF_A, unauthDeps);
  assert.strictEqual(r4.ok, false);
  if (!r4.ok) assert.strictEqual(r4.status, 401);
  console.log("✓ Unauthenticated requests rejected with 401");

  // 2. Invalid identifiers -> 400
  const ownerADeps = makeMockDeps(OWNER_A);
  const bad1 = await requireMessOwner("not-a-uuid", ownerADeps);
  assert.strictEqual(bad1.ok, false);
  if (!bad1.ok) assert.strictEqual(bad1.status, 400);

  const bad2 = await requireMembershipAccess("", ownerADeps);
  assert.strictEqual(bad2.ok, false);
  if (!bad2.ok) assert.strictEqual(bad2.status, 400);

  const bad3 = await requireMealEntryAccess("12345", ownerADeps);
  assert.strictEqual(bad3.ok, false);
  if (!bad3.ok) assert.strictEqual(bad3.status, 400);
  console.log("✓ Invalid/malformed identifiers rejected with 400");

  // 3. Cross-tenant access (Owner B trying to access Owner A's mess/member/entry) -> 403
  const ownerBDeps = makeMockDeps(OWNER_B);
  const xt1 = await requireMessOwner(MESS_A, ownerBDeps);
  assert.strictEqual(xt1.ok, false);
  if (!xt1.ok) assert.strictEqual(xt1.status, 403);

  const xt2 = await requireMembershipAccess(MEM_A, "owner", ownerBDeps);
  assert.strictEqual(xt2.ok, false);
  if (!xt2.ok) assert.strictEqual(xt2.status, 403);

  const xt3 = await requireMealEntryAccess(ENTRY_A, "owner", ownerBDeps);
  assert.strictEqual(xt3.ok, false);
  if (!xt3.ok) assert.strictEqual(xt3.status, 403);
  console.log("✓ Cross-tenant owner access blocked with 403");

  // 4. Incorrect resource ownership (Student B accessing Student A's resources) -> 403
  const studentBDeps = makeMockDeps(STUDENT_B);
  const own1 = await requireMembershipAccess(MEM_A, "student", studentBDeps);
  assert.strictEqual(own1.ok, false);
  if (!own1.ok) assert.strictEqual(own1.status, 403);

  const own2 = await requireMealEntryAccess(ENTRY_A, "student", studentBDeps);
  assert.strictEqual(own2.ok, false);
  if (!own2.ok) assert.strictEqual(own2.status, 403);

  const own3 = await requireNotificationOwner(NOTIF_A, studentBDeps);
  assert.strictEqual(own3.ok, false);
  if (!own3.ok) assert.strictEqual(own3.status, 403);
  console.log("✓ Cross-student resource access blocked with 403");

  // 5. Insufficient privileges (Student A trying to invoke owner-only checks) -> 403
  const studentADeps = makeMockDeps(STUDENT_A);
  const priv1 = await requireMessOwner(MESS_A, studentADeps);
  assert.strictEqual(priv1.ok, false);
  if (!priv1.ok) assert.strictEqual(priv1.status, 403);

  const priv2 = await requireMembershipAccess(MEM_A, "owner", studentADeps);
  assert.strictEqual(priv2.ok, false);
  if (!priv2.ok) assert.strictEqual(priv2.status, 403);
  console.log("✓ Insufficient privileges (student -> owner action) blocked with 403");

  // 6. Valid authorized requests -> ok: true
  const ok1 = await requireMessOwner(MESS_A, ownerADeps);
  assert.strictEqual(ok1.ok, true);

  const ok2 = await requireMembershipAccess(MEM_A, "owner", ownerADeps);
  assert.strictEqual(ok2.ok, true);

  const ok3 = await requireMembershipAccess(MEM_A, "student", studentADeps);
  assert.strictEqual(ok3.ok, true);

  const ok4 = await requireMealEntryAccess(ENTRY_A, "either", studentADeps);
  assert.strictEqual(ok4.ok, true);

  const ok5 = await requireNotificationOwner(NOTIF_A, studentADeps);
  assert.strictEqual(ok5.ok, true);
  console.log("✓ Valid authorized owner & student requests succeeded");

  console.log("\nALL AUTH & TENANT ISOLATION REGRESSION TESTS PASSED!");
}

runTests().catch((err) => {
  console.error("Security regression test failed:", err);
  process.exit(1);
});
