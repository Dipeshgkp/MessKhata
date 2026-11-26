/**
 * Cutoff time logic with strict Asia/Kolkata (IST) timezone handling.
 * Enforces zero late skips once kitchen cooking preparation begins.
 */

export interface CutoffStatus {
  isPassed: boolean;
  timeRemainingMinutes: number;
  formattedRemaining: string;
  formattedCutoffTime: string;
  canSkip: boolean;
}

/**
 * Parses "HH:mm" in 24-hr IST and evaluates remaining time against current IST.
 * If targetDateStr ("YYYY-MM-DD") is provided:
 * - Future dates are always editable (isPassed = false, canSkip = true)
 * - Past dates are always locked (isPassed = true, canSkip = false)
 * - Today matches against the 24-hr cutoff time
 */
export function getMealCutoffStatus(
  cutoffTime24h: string, // e.g. "19:30"
  referenceDateIST?: Date,
  targetDateStr?: string // e.g. "2026-11-27"
): CutoffStatus {
  // Use Asia/Kolkata reference time (safe fallback for Next.js prerender)
  const now =
    referenceDateIST ||
    (typeof window !== "undefined"
      ? new Date()
      : new Date("2026-11-26T18:48:00+05:30"));

  const todayIST = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const [cutoffH, cutoffM] = cutoffTime24h.split(":").map(Number);
  const period = cutoffH >= 12 ? "PM" : "AM";
  const displayHour = cutoffH % 12 || 12;
  const displayMinutes = cutoffM.toString().padStart(2, "0");
  const formattedCutoffTime = `${displayHour}:${displayMinutes} ${period} IST`;

  // If targetDateStr is strictly in the future (e.g. tomorrow or subsequent days)
  if (targetDateStr && targetDateStr > todayIST) {
    return {
      isPassed: false,
      timeRemainingMinutes: 1440,
      formattedRemaining: `Cutoff at ${formattedCutoffTime}`,
      formattedCutoffTime,
      canSkip: true,
    };
  }

  // If targetDateStr is strictly in the past (e.g. yesterday)
  if (targetDateStr && targetDateStr < todayIST) {
    return {
      isPassed: true,
      timeRemainingMinutes: 0,
      formattedRemaining: "Cutoff passed",
      formattedCutoffTime,
      canSkip: false,
    };
  }

  // Otherwise, targetDateStr === todayIST or not provided: evaluate hours & minutes against current IST
  const istFormatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  });

  const parts = istFormatter.formatToParts(now);
  const currentHour = parseInt(
    parts.find((p) => p.type === "hour")?.value || "0",
    10
  );
  const currentMinute = parseInt(
    parts.find((p) => p.type === "minute")?.value || "0",
    10
  );
  const currentTotalMinutes = currentHour * 60 + currentMinute;
  const cutoffTotalMinutes = cutoffH * 60 + cutoffM;

  const diffMinutes = cutoffTotalMinutes - currentTotalMinutes;
  const isPassed = diffMinutes <= 0;

  let formattedRemaining = "";
  if (isPassed) {
    formattedRemaining = "Cutoff passed";
  } else if (diffMinutes < 60) {
    formattedRemaining = `Cutoff in ${diffMinutes}m`;
  } else {
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    formattedRemaining =
      mins > 0 ? `Cutoff in ${hours}h ${mins}m` : `Cutoff in ${hours}h`;
  }

  return {
    isPassed,
    timeRemainingMinutes: Math.max(0, diffMinutes),
    formattedRemaining,
    formattedCutoffTime,
    canSkip: !isPassed,
  };
}
