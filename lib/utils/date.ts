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

/**
 * Adds exact 1 calendar month to a YYYY-MM-DD string in IST,
 * clamping cleanly to month end (e.g. 2026-12-09 -> 2027-01-09, 2027-01-31 -> 2027-02-28).
 */
export function addOneMonthClampedIST(dateStr: string): string {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10); // 1-indexed (1 to 12)
  const day = parseInt(dayStr, 10);

  month += 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }

  // Days in target month (0th day of next month is last day of target month)
  const daysInMonth = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(day, daysInMonth);

  const mm = String(month).padStart(2, "0");
  const dd = String(clampedDay).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

// Backward-compatible alias
export const addDaysToDateStr = addDaysIST;
