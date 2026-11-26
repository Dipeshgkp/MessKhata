/**
 * Utility functions for 12-hour AM/PM time formatting and conversion.
 * MessKhata UI presents all times in user-friendly 12-hour format ("12:30 PM", "7:30 PM"),
 * while the Supabase database and cutoff logic store standard 24-hour "HH:MM" strings.
 */

export interface Time12hParts {
  hour12: number; // 1 to 12
  minute: string; // "00", "15", "30", "45", etc.
  period: "AM" | "PM";
}

/**
 * Formats a 24-hour time string ("14:30" or "14:30:00") into a clean 12-hour AM/PM string ("2:30 PM").
 * Handles edge cases like "00:00" -> "12:00 AM", "12:00" -> "12:00 PM", and single-digit hours.
 */
export function formatTime12h(time24?: string | null): string {
  if (!time24 || typeof time24 !== "string") return "";

  const trimmed = time24.trim();
  if (!trimmed) return "";

  // If already formatted in AM/PM (e.g. "12:30 PM"), normalize spacing and return
  if (/AM|PM/i.test(trimmed)) {
    return trimmed.replace(/^0(\d):/, "$1:").toUpperCase();
  }

  const parts = trimmed.split(":");
  if (parts.length < 2) return trimmed;

  const rawHours = parseInt(parts[0], 10);
  const rawMinutes = parseInt(parts[1], 10);

  if (isNaN(rawHours) || isNaN(rawMinutes)) return trimmed;

  const period: "AM" | "PM" = rawHours >= 12 ? "PM" : "AM";
  const hour12 = rawHours % 12 || 12;
  const minutePadded = rawMinutes.toString().padStart(2, "0");

  return `${hour12}:${minutePadded} ${period}`;
}

/**
 * Formats a start and end time into a clean 12-hour range string (e.g. "12:30 PM – 2:30 PM").
 */
export function formatTimeRange12h(startTime24?: string | null, endTime24?: string | null): string {
  const start = formatTime12h(startTime24);
  const end = formatTime12h(endTime24);

  if (start && end) return `${start} – ${end}`;
  if (start) return start;
  if (end) return end;
  return "";
}

/**
 * Splits a 24-hour "HH:MM" string into { hour12, minute, period }.
 */
export function splitTime24h(time24?: string | null): Time12hParts {
  if (!time24 || typeof time24 !== "string") {
    return { hour12: 12, minute: "00", period: "PM" };
  }

  const [hStr, mStr] = time24.trim().split(":");
  const rawH = parseInt(hStr || "12", 10);
  const rawM = parseInt(mStr || "0", 10);

  const safeH = isNaN(rawH) ? 12 : rawH;
  const safeM = isNaN(rawM) ? 0 : rawM;

  const period: "AM" | "PM" = safeH >= 12 ? "PM" : "AM";
  const hour12 = safeH % 12 || 12;
  const minute = safeM.toString().padStart(2, "0");

  return { hour12, minute, period };
}

/**
 * Joins 12-hour parts into a standard 24-hour "HH:MM" string for Supabase storage.
 */
export function joinTime24h(hour12: number, minute: string | number, period: "AM" | "PM"): string {
  let h24 = hour12 % 12;
  if (period === "PM") {
    h24 += 12;
  }

  const hStr = h24.toString().padStart(2, "0");
  const mStr = minute.toString().padStart(2, "0");

  return `${hStr}:${mStr}`;
}
