/**
 * Safe calendar date arithmetic & Asia/Kolkata timezone helpers.
 * Canonical implementation in lib/utils/date.ts.
 */

export {
  IST_TIMEZONE,
  getTodayIST,
  addDaysIST,
  addDaysToDateStr,
  formatDatePartsIST,
  getWeekdayNameIST,
  getMonthDateRangeIST,
  addOneMonthClampedIST,
} from "@/lib/utils/date";

export function getMonthDateRange(referenceDate: Date = new Date()): {
  startOfMonth: string;
  endOfMonth: string;
} {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth(); // 0-indexed
  const lastDay = new Date(year, month + 1, 0).getDate();
  const monthPadded = String(month + 1).padStart(2, "0");
  const startOfMonth = `${year}-${monthPadded}-01`;
  const endOfMonth = `${year}-${monthPadded}-${String(lastDay).padStart(2, "0")}`;
  return { startOfMonth, endOfMonth };
}
