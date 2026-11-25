/**
 * Pure domain functions for INR Currency & integer Paise calculations.
 * Indian Rupee is stored in Postgres as integer paise (₹80 = 8000 paise).
 * Avoids floating-point rounding errors in multi-month billing ledgers.
 */

/**
 * Format paise (integer) to formatted INR string with ₹ symbol.
 * Example: 8000 -> "₹80", 8050 -> "₹80.50", 125000 -> "₹1,250", -45000 -> "-₹450"
 */
export function formatPaise(
  paise: number,
  options?: {
    showDecimalsAlways?: boolean;
    includeSymbol?: boolean;
  }
): string {
  const { showDecimalsAlways = false, includeSymbol = true } = options || {};
  const isNegative = paise < 0;
  const absPaise = Math.abs(paise);

  const rupees = Math.floor(absPaise / 100);
  const remainingPaise = absPaise % 100;

  // Indian number grouping (lakhs/crores): e.g. 1,50,000
  const rupeesFormatted = new Intl.NumberFormat("en-IN").format(rupees);

  let formattedValue: string;
  if (remainingPaise > 0 || showDecimalsAlways) {
    const paisePadded = remainingPaise.toString().padStart(2, "0");
    formattedValue = `${rupeesFormatted}.${paisePadded}`;
  } else {
    formattedValue = rupeesFormatted;
  }

  const prefix = includeSymbol ? "₹" : "";
  return isNegative ? `-${prefix}${formattedValue}` : `${prefix}${formattedValue}`;
}

/**
 * Convert user rupee input string or number to integer paise.
 * Example: "80" -> 8000, "80.5" -> 8050, 120 -> 12000
 */
export function rupeesToPaise(rupees: number | string): number {
  if (typeof rupees === "string") {
    const clean = rupees.replace(/[^0-9.]/g, "");
    const parsed = parseFloat(clean);
    if (isNaN(parsed)) return 0;
    return Math.round(parsed * 100);
  }
  return Math.round(rupees * 100);
}

/**
 * Calculate meal cost for given portion and optional special items.
 * Half portion default is configured (e.g. 75% of full or explicit paise).
 */
export function calculateMealCost(params: {
  fullBasePaise: number;
  halfBasePaise?: number;
  portion: "HALF" | "FULL" | "CUSTOM";
  portionMultiplier?: number;
  specialItemPaise?: number;
}): {
  basePaise: number;
  specialPaise: number;
  totalPaise: number;
} {
  const {
    fullBasePaise,
    halfBasePaise,
    portion,
    portionMultiplier = 0.75,
    specialItemPaise = 0,
  } = params;

  let basePaise = fullBasePaise;
  if (portion === "HALF") {
    basePaise =
      halfBasePaise !== undefined
        ? halfBasePaise
        : Math.round(fullBasePaise * portionMultiplier);
  }

  const totalPaise = basePaise + specialItemPaise;
  return {
    basePaise,
    specialPaise: specialItemPaise,
    totalPaise,
  };
}
