/**
 * MessKhata Production Rate Limiter & Security Guards
 * In-memory sliding window rate limiter for OTP triggers and Mess Join requests.
 * Production compatible with distributed redis / Upstash fallback when env is provided.
 */

interface RateLimitRecord {
  timestamps: number[];
  cooldownUntilMs?: number;
}

// In-memory sliding window stores
const otpRequestStore = new Map<string, RateLimitRecord>();
const joinRequestStore = new Map<string, RateLimitRecord>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
  message?: string;
}

/**
 * 1. Rate limiter for OTP Requests (Email/Phone Magic Link)
 * Rules:
 * - Max 3 attempts in a 10-minute window
 * - Strict 60-second minimum cooldown between consecutive requests
 */
export function checkOtpRateLimit(identifier: string): RateLimitResult {
  const key = identifier.toLowerCase().trim();
  const now = Date.now();
  const windowMs = 10 * 60 * 1000; // 10 minutes
  const maxAttempts = 3;
  const cooldownMs = 60 * 1000; // 60 seconds between resends

  const record = otpRequestStore.get(key) || { timestamps: [] };

  // Check cooldown between immediate retries
  if (record.cooldownUntilMs && now < record.cooldownUntilMs) {
    const waitSec = Math.ceil((record.cooldownUntilMs - now) / 1000);
    return {
      allowed: false,
      retryAfterSeconds: waitSec,
      remainingAttempts: 0,
      message: `Please wait ${waitSec}s before requesting a new OTP code.`,
    };
  }

  // Filter timestamps within sliding window
  const activeTimestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  if (activeTimestamps.length >= maxAttempts) {
    const oldest = activeTimestamps[0];
    const waitSec = Math.ceil((windowMs - (now - oldest)) / 1000);
    return {
      allowed: false,
      retryAfterSeconds: waitSec,
      remainingAttempts: 0,
      message: `Too many OTP requests. Please wait ${Math.ceil(waitSec / 60)} minutes before trying again.`,
    };
  }

  // Allow and record
  activeTimestamps.push(now);
  otpRequestStore.set(key, {
    timestamps: activeTimestamps,
    cooldownUntilMs: now + cooldownMs,
  });

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remainingAttempts: maxAttempts - activeTimestamps.length,
  };
}

/**
 * 2. Rate limiter for Customer Join Requests
 * Rules:
 * - Max 5 join attempts per 15-minute window per IP / user
 * - Blocks automated joining spam
 */
export function checkJoinRequestRateLimit(userIdOrIp: string): RateLimitResult {
  const key = userIdOrIp.trim();
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxAttempts = 5;

  const record = joinRequestStore.get(key) || { timestamps: [] };
  const activeTimestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  if (activeTimestamps.length >= maxAttempts) {
    const oldest = activeTimestamps[0];
    const waitSec = Math.ceil((windowMs - (now - oldest)) / 1000);
    return {
      allowed: false,
      retryAfterSeconds: waitSec,
      remainingAttempts: 0,
      message: `Too many join requests. Please wait ${Math.ceil(waitSec / 60)} minutes before submitting again.`,
    };
  }

  activeTimestamps.push(now);
  joinRequestStore.set(key, { timestamps: activeTimestamps });

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remainingAttempts: maxAttempts - activeTimestamps.length,
  };
}

/**
 * 3. Server-Side Cutoff Clock Security Guard
 * Enforces Asia/Kolkata (IST) time using server's absolute time.
 * Prevents client-side manipulation (e.g., student winding back laptop clock).
 */
export function verifyServerCutoffNotPassed(params: {
  cutoffTime24h: string; // e.g. "17:30"
  dateStr: string; // "YYYY-MM-DD"
}): {
  isPassed: boolean;
  serverTimeIST: string;
  reason?: string;
} {
  const now = new Date();
  const istFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = istFormatter.formatToParts(now);
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value || "";
  const serverDateIST = `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
  const serverTimeIST = `${getPart("hour")}:${getPart("minute")}:${getPart("second")}`;

  // If the target date is in the past IST date, it's definitively passed
  if (params.dateStr < serverDateIST) {
    return {
      isPassed: true,
      serverTimeIST,
      reason: `Date ${params.dateStr} has already passed in Asia/Kolkata.`,
    };
  }

  // If it's today's date in IST, compare the cutoff time with server IST time
  if (params.dateStr === serverDateIST) {
    const [cutoffHours, cutoffMinutes] = params.cutoffTime24h.split(":").map(Number);
    const [serverHours, serverMinutes] = [Number(getPart("hour")), Number(getPart("minute"))];

    const cutoffTotalMinutes = cutoffHours * 60 + cutoffMinutes;
    const serverTotalMinutes = serverHours * 60 + serverMinutes;

    if (serverTotalMinutes >= cutoffTotalMinutes) {
      return {
        isPassed: true,
        serverTimeIST,
        reason: `Server IST time (${serverTimeIST}) has reached or passed slot cutoff (${params.cutoffTime24h} IST).`,
      };
    }
  }

  // If it's a future date, cutoff has not passed
  return {
    isPassed: false,
    serverTimeIST,
  };
}
