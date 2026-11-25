/**
 * Pure domain logic for generating rolling expected meal_entries upon member approval
 * and extending the rolling 14-day window nightly.
 */

export interface SlotConfig {
  id: string;
  name: string;
  openWeekdays: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  defaultPortionTypeId: string;
  defaultPricePaise: number;
}

export interface HolidayConfig {
  date: string; // "YYYY-MM-DD"
  slotId?: string | null; // null means full-day
}

export interface PauseConfig {
  fromDate: string; // "YYYY-MM-DD"
  toDate: string;
}

export interface GeneratedMealEntry {
  messId: string;
  membershipId: string;
  date: string; // "YYYY-MM-DD"
  slotId: string;
  status: "expected" | "skipped";
  portionTypeId: string;
  pricePaiseSnapshot: number;
  source: "system";
  overrideNote?: string;
}

/**
 * Generates expected meal entries for a member for `daysAhead` days (default 14),
 * strictly respecting:
 * 1. Mess open weekdays per slot
 * 2. Declared mess holidays (full day or slot specific)
 * 3. Member pauses (vacations)
 * 4. Member default chosen portions per slot
 */
export function generateRollingMealEntries(params: {
  messId: string;
  membershipId: string;
  startDateStr: string; // "YYYY-MM-DD"
  daysAhead?: number; // default 14
  slots: SlotConfig[];
  holidays?: HolidayConfig[];
  pauses?: PauseConfig[];
  defaultPortions?: Record<string, { portionTypeId: string; pricePaise: number }>;
}): GeneratedMealEntry[] {
  const {
    messId,
    membershipId,
    startDateStr,
    daysAhead = 14,
    slots,
    holidays = [],
    pauses = [],
    defaultPortions = {},
  } = params;

  const entries: GeneratedMealEntry[] = [];
  const [startYear, startMonth, startDay] = startDateStr.split("-").map(Number);
  const baseDate = new Date(Date.UTC(startYear, startMonth - 1, startDay));

  for (let i = 0; i < daysAhead; i++) {
    const current = new Date(baseDate.getTime() + i * 24 * 60 * 60 * 1000);
    const yyyy = current.getUTCFullYear();
    const mm = String(current.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(current.getUTCDate()).padStart(2, "0");
    const dateStr = `${yyyy}-${mm}-${dd}`;
    const weekday = current.getUTCDay(); // 0=Sun, 1=Mon ... 6=Sat

    // Check if this date falls within any active member pause interval
    const isPaused = pauses.some(
      (p) => dateStr >= p.fromDate && dateStr <= p.toDate
    );

    for (const slot of slots) {
      // 1. Check if slot is open on this weekday
      if (!slot.openWeekdays.includes(weekday)) {
        continue;
      }

      // 2. Check if there is a holiday closure on this date for this slot or full day
      const isHoliday = holidays.some(
        (h) => h.date === dateStr && (!h.slotId || h.slotId === slot.id)
      );

      if (isHoliday) {
        continue; // Closed for holiday
      }

      // 3. Resolve portion and price (from member's default preference or slot default)
      const slotPref = defaultPortions[slot.id];
      const portionTypeId = slotPref?.portionTypeId || slot.defaultPortionTypeId;
      const pricePaiseSnapshot =
        slotPref?.pricePaise !== undefined
          ? slotPref.pricePaise
          : slot.defaultPricePaise;

      entries.push({
        messId,
        membershipId,
        date: dateStr,
        slotId: slot.id,
        status: isPaused ? "skipped" : "expected",
        portionTypeId,
        pricePaiseSnapshot,
        source: "system",
        overrideNote: isPaused ? "Member vacation pause" : undefined,
      });
    }
  }

  return entries;
}
