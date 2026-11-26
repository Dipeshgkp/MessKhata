export type MealSlotType = "MORNING" | "LUNCH" | "SNACKS" | "DINNER" | "CUSTOM";

export type PortionType = "HALF" | "FULL" | "CUSTOM";

export type BillingPlanType = "PAY_PER_MEAL" | "WEEKLY" | "MONTHLY_FIXED" | "MONTHLY_CONSUMED";

export interface MealSlotConfig {
  id: string;
  name: string; // e.g. "Lunch", "Dinner"
  slotType: MealSlotType;
  startTime: string; // "12:30"
  endTime: string; // "14:30"
  cutoffTime: string; // "10:30" - students cannot skip after this
  basePricePaise: {
    FULL: number;
    HALF?: number;
  };
  isActive: boolean;
}

export interface MessConfig {
  id: string;
  name: string;
  code: string; // 6-char unique join code e.g. "MK7821"
  ownerId: string;
  phone: string;
  address: string;
  city: string;
  openDays: number[]; // 0=Sun, 1=Mon ... 6=Sat
  mealSlots: MealSlotConfig[];
  billingPlans: BillingPlanType[];
  allowWalkIns: boolean;
  currency: "INR";
  timezone: "Asia/Kolkata";
}

export interface MealAttendanceRecord {
  id: string;
  userId: string;
  messId: string;
  slotId: string;
  date: string; // YYYY-MM-DD
  status: "EATING" | "SKIPPED" | "GUEST_WALKIN";
  portion: PortionType;
  totalPaise: number;
  specialItemName?: string;
  specialItemPaise?: number;
  skippedAt?: string;
}
