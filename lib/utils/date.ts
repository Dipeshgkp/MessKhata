/**
 * Canonical Asia/Kolkata (IST) Date Utilities
 * Enforces Asia/Kolkata timezone so UTC offsets never lag or shift dates backward.
 */

export const IST_TIMEZONE = "Asia/Kolkata";

/**
 * Returns today's date formatted as 'YYYY-MM-DD' in Asia/Kolkata (IST) timezone.
 */
export function getTodayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Safely adds or subtracts days from a YYYY-MM-DD string in Asia/Kolkata timezone.
 * Anchors at noon (T12:00:00+05:30) to prevent DST or boundary drifts.
 */
export function addDaysIST(dateStr: string, days: number): string {
  const anchorDate = new Date(`${dateStr}T12:00:00+05:30`);
  anchorDate.setDate(anchorDate.getDate() + days);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(anchorDate);
}

/**
 * Formats a YYYY-MM-DD string into uppercase IST parts:
 * { dayShort: 'FRI', dayNum: '27', monthShort: 'NOV' }
 * Anchored at T12:00:00+05:30 so local browser timezone offsets can never shift a date backward.
 */
export function formatDatePartsIST(dateStr: string): {
  dayShort: string;
  dayNum: string;
  monthShort: string;
} {
  const anchorDate = new Date(`${dateStr}T12:00:00+05:30`);

  const dayShort = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: IST_TIMEZONE,
  })
    .format(anchorDate)
    .toUpperCase();

  const dayNum = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    timeZone: IST_TIMEZONE,
  }).format(anchorDate);

  const monthShort = new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: IST_TIMEZONE,
  })
    .format(anchorDate)
    .toUpperCase();

  return { dayShort, dayNum, monthShort };
}

/**
 * Returns the weekday name (e.g. "Friday" or "Fri") for a date in Asia/Kolkata.
 */
export function getWeekdayNameIST(
  dateInput: Date | string,
  style: "long" | "short" = "long"
): string {
  const d = typeof dateInput === "string" ? new Date(`${dateInput}T12:00:00+05:30`) : dateInput;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: style,
    timeZone: IST_TIMEZONE,
  }).format(d);
}

/**
 * Returns start and end of month strings in YYYY-MM-DD format in IST.
 */
export function getMonthDateRangeIST(referenceDateStr: string = getTodayIST()): {
  startOfMonth: string;
  endOfMonth: string;
} {
  const [yearStr, monthStr] = referenceDateStr.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1-indexed

  const lastDay = new Date(year, month, 0).getDate();
  const monthPadded = String(month).padStart(2, "0");

  return {
    startOfMonth: `${year}-${monthPadded}-01`,
    endOfMonth: `${year}-${monthPadded}-${String(lastDay).padStart(2, "0")}`,
  };
}

// Backward-compatible alias
export const addDaysToDateStr = addDaysIST;
