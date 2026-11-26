/**
 * Safe calendar date arithmetic & Asia/Kolkata timezone helpers.
 * Prevents invalid dates like '2026-11-31' that break PostgreSQL queries.
 */

export const IST_TIMEZONE = "Asia/Kolkata";

/**
 * Returns today's date formatted as 'YYYY-MM-DD' in Asia/Kolkata timezone.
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
 * Returns safe start and end of month strings for a given date in YYYY-MM-DD format.
 * Accurately determines whether the month ends on the 28th, 29th, 30th, or 31st.
 */
export function getMonthDateRange(referenceDate: Date = new Date()): {
  startOfMonth: string;
  endOfMonth: string;
} {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth(); // 0-indexed

  // Day 0 of the next month is the last day of the current month
  const lastDay = new Date(year, month + 1, 0).getDate();

  const monthPadded = String(month + 1).padStart(2, "0");
  const startOfMonth = `${year}-${monthPadded}-01`;
  const endOfMonth = `${year}-${monthPadded}-${String(lastDay).padStart(2, "0")}`;

  return { startOfMonth, endOfMonth };
}

/**
 * Formats a date or YYYY-MM-DD string into its full weekday name in Asia/Kolkata.
 * (e.g. "Thursday" for 2026-11-26).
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
 * Adds or subtracts days from a YYYY-MM-DD string safely using UTC arithmetic.
 */
export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().split("T")[0];
}
