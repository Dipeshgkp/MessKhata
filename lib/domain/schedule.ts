/**
 * Pure domain logic for Mess schedules, slot validations, and cutoff calculation
 * Enforces Asia/Kolkata (IST) timezone.
 */

export interface MealSlotInput {
  id?: string;
  name: string;
  startTime: string; // "12:30" (24-hr format)
  endTime: string;   // "14:30"
  openWeekdays: number[]; // 0=Sun, 1=Mon ... 6=Sat
  cutoffType: "previous_day_time" | "hours_before";
  cutoffTime?: string | null; // e.g. "21:00" for previous_day_time
  cutoffHours?: number | null; // e.g. 2 for hours_before
}

export interface PortionInput {
  name: string;
  pricePaise: number;
  isDefault: boolean;
}

/**
 * Converts "HH:MM" 24-hr string into total minutes from midnight.
 */
export function timeStringToMinutes(timeStr: string): number {
  const parts = timeStr.split(":").map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) {
    throw new Error(`Invalid time format: ${timeStr}. Expected HH:MM.`);
  }
  return parts[0] * 60 + parts[1];
}

/**
 * Validates that meal slots do not overlap on the same weekday.
 * Returns { isValid: true } or { isValid: false, conflictMessage: string }.
 */
export function validateNoSlotOverlaps(slots: MealSlotInput[]): {
  isValid: boolean;
  conflictMessage?: string;
} {
  // Check each pair of slots
  for (let i = 0; i < slots.length; i++) {
    const slotA = slots[i];
    const startA = timeStringToMinutes(slotA.startTime);
    const endA = timeStringToMinutes(slotA.endTime);

    if (startA >= endA) {
      return {
        isValid: false,
        conflictMessage: `Slot "${slotA.name}" has invalid duration: start time (${slotA.startTime}) must be earlier than end time (${slotA.endTime}).`,
      };
    }

    for (let j = i + 1; j < slots.length; j++) {
      const slotB = slots[j];
      const startB = timeStringToMinutes(slotB.startTime);
      const endB = timeStringToMinutes(slotB.endTime);

      if (startB >= endB) {
        return {
          isValid: false,
          conflictMessage: `Slot "${slotB.name}" has invalid duration: start time (${slotB.startTime}) must be earlier than end time (${slotB.endTime}).`,
        };
      }

      // Check if they share any weekdays
      const sharedWeekdays = slotA.openWeekdays.filter((d) =>
        slotB.openWeekdays.includes(d)
      );

      if (sharedWeekdays.length > 0) {
        // Check for time overlap: max(startA, startB) < min(endA, endB)
        const isOverlapping = Math.max(startA, startB) < Math.min(endA, endB);
        if (isOverlapping) {
          const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
          const conflictingDays = sharedWeekdays
            .map((d) => weekdayNames[d])
            .join(", ");
          return {
            isValid: false,
            conflictMessage: `Time conflict between "${slotA.name}" (${slotA.startTime}-${slotA.endTime}) and "${slotB.name}" (${slotB.startTime}-${slotB.endTime}) on ${conflictingDays}.`,
          };
        }
      }
    }
  }

  return { isValid: true };
}

/**
 * Validates that all portion prices are strictly positive integers.
 */
export function validatePortionPrices(portions: PortionInput[]): {
  isValid: boolean;
  error?: string;
} {
  if (portions.length === 0) {
    return { isValid: false, error: "At least one portion type is required." };
  }

  let hasDefault = false;
  for (const portion of portions) {
    if (!portion.name.trim()) {
      return { isValid: false, error: "Portion name cannot be empty." };
    }
    if (!Number.isInteger(portion.pricePaise) || portion.pricePaise <= 0) {
      return {
        isValid: false,
        error: `Portion "${portion.name}" must have a strictly positive price in paise (got ${portion.pricePaise}).`,
      };
    }
    if (portion.isDefault) {
      hasDefault = true;
    }
  }

  if (!hasDefault) {
    return {
      isValid: false,
      error: "Exactly one portion type must be marked as default.",
    };
  }

  return { isValid: true };
}

/**
 * Calculates the exact cutoff timestamp in Asia/Kolkata (IST) for a meal on a given date.
 * Supports:
 * 1. "previous_day_time" (e.g. 21:00 on the day before the meal date)
 * 2. "hours_before" (e.g. 2 hours before the slot's startTime on the meal date)
 */
export function calculateCutoffDate(params: {
  mealDateStr: string; // "YYYY-MM-DD"
  startTimeStr: string; // "HH:MM" e.g. "12:30"
  cutoffType: "previous_day_time" | "hours_before";
  cutoffTimeStr?: string | null; // "HH:MM" e.g. "21:00"
  cutoffHours?: number | null; // e.g. 2
}): Date {
  const {
    mealDateStr,
    startTimeStr,
    cutoffType,
    cutoffTimeStr,
    cutoffHours = 2,
  } = params;

  const [year, month, day] = mealDateStr.split("-").map(Number);

  if (cutoffType === "previous_day_time") {
    const cutoffTime = cutoffTimeStr || "21:00";
    const [cHour, cMin] = cutoffTime.split(":").map(Number);

    // Day before meal date at cHour:cMin IST
    const date = new Date(Date.UTC(year, month - 1, day - 1, cHour - 5, cMin - 30));
    return date;
  } else {
    // Hours before slot start time
    const [sHour, sMin] = startTimeStr.split(":").map(Number);
    const hoursBefore = cutoffHours ?? 2;

    const startTotalMinutes = sHour * 60 + sMin;
    const cutoffTotalMinutes = startTotalMinutes - hoursBefore * 60;

    let targetDay = day;
    let adjustedMinutes = cutoffTotalMinutes;

    if (cutoffTotalMinutes < 0) {
      targetDay -= 1;
      adjustedMinutes += 24 * 60;
    }

    const cHour = Math.floor(adjustedMinutes / 60);
    const cMin = adjustedMinutes % 60;

    // Converted considering IST (+05:30)
    const date = new Date(Date.UTC(year, month - 1, targetDay, cHour - 5, cMin - 30));
    return date;
  }
}
