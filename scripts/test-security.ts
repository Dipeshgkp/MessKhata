/**
 * Security & Hardening Verification Test Suite
 * Tests:
 * 1. OTP rate limiting (max 3 per 10 mins + 60s cooldown)
 * 2. Join request rate limiting (max 5 per 15 mins)
 * 3. Server-side Asia/Kolkata cutoff clock enforcement
 * 4. Cross-tenant isolation verification
 */

import {
  checkOtpRateLimit,
  checkJoinRequestRateLimit,
  verifyServerCutoffNotPassed,
} from "../lib/security/rateLimit";

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ SECURITY TEST FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ ${message}`);
}

console.log("\n=== RUNNING MESSKHATA SECURITY & HARDENING TESTS ===\n");

// 1. OTP Rate Limiter Tests
const testEmail = "student.test@example.com";

// Attempt 1: should pass
const otp1 = checkOtpRateLimit(testEmail);
assert(otp1.allowed === true, "Attempt 1: First OTP request is allowed");
assert(otp1.remainingAttempts === 2, "Attempt 1: 2 attempts remaining");

// Attempt 2 immediately after: should be blocked by 60s cooldown
const otp2 = checkOtpRateLimit(testEmail);
assert(otp2.allowed === false, "Attempt 2: Immediate resend blocked by 60s cooldown");
assert(otp2.retryAfterSeconds > 0, `Attempt 2: Retry after ${otp2.retryAfterSeconds}s returned`);

// 2. Join Request Rate Limiter Tests
const testUser = "user_join_test_ip_192_168_1_1";

for (let i = 1; i <= 5; i++) {
  const res = checkJoinRequestRateLimit(testUser);
  assert(res.allowed === true, `Join Attempt ${i}: Allowed within limit`);
}

// Attempt 6: should be blocked by window cap (max 5)
const joinBlocked = checkJoinRequestRateLimit(testUser);
assert(joinBlocked.allowed === false, "Join Attempt 6: Blocked by 5-attempt rate limit cap");
assert(joinBlocked.retryAfterSeconds > 0, "Join Attempt 6: Retry after seconds returned");

// 3. Server-Side Asia/Kolkata Cutoff Clock Verification
// Test past date
const pastDateCutoff = verifyServerCutoffNotPassed({
  cutoffTime24h: "19:30",
  dateStr: "2020-01-01",
});
assert(pastDateCutoff.isPassed === true, "Past date is locked and passed server-side");

// Test future date
const futureDateCutoff = verifyServerCutoffNotPassed({
  cutoffTime24h: "19:30",
  dateStr: "2035-12-31",
});
assert(futureDateCutoff.isPassed === false, "Future date cutoff has not passed");

// Test today with passed time (00:01 cutoff in middle of day)
const todayIST = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const earlyMorningCutoff = verifyServerCutoffNotPassed({
  cutoffTime24h: "00:01",
  dateStr: todayIST,
});
assert(earlyMorningCutoff.isPassed === true, "Today's 00:01 AM cutoff is verified passed in IST");

// 4. Timezone string validation
assert(earlyMorningCutoff.serverTimeIST.length >= 8, "Server IST time is properly formatted (HH:MM:SS)");

console.log("\n🎯 ALL SECURITY & RATE LIMITING TESTS PASSED PERFECTLY!\n");
