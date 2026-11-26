/**
 * Offline Skip Queue for MessKhata
 * Safely persists meal skip toggles when hostel internet drops or runs offline,
 * and synchronizes automatically with Supabase once network connectivity is restored.
 */

export interface PendingSkipItem {
  id: string;
  mealEntryId: string;
  currentStatus: "expected" | "skipped";
  cutoffTime24h: string;
  dateStr: string;
  queuedAt: number;
}

const STORAGE_KEY = "messkhata_offline_skip_queue";

export function getPendingSkips(): PendingSkipItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineSkip(item: Omit<PendingSkipItem, "id" | "queuedAt">): PendingSkipItem {
  const current = getPendingSkips();
  const newItem: PendingSkipItem = {
    ...item,
    id: `queue-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    queuedAt: Date.now(),
  };

  // Replace any existing queued action for the same meal entry
  const filtered = current.filter((q) => q.mealEntryId !== item.mealEntryId);
  filtered.push(newItem);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.warn("Failed to write to offline skip queue:", err);
  }

  return newItem;
}

export function removePendingSkip(queueId: string) {
  if (typeof window === "undefined") return;
  const current = getPendingSkips();
  const filtered = current.filter((q) => q.id !== queueId);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.warn("Failed to update offline skip queue:", err);
  }
}

export function clearPendingSkips() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn("Failed to clear offline skip queue:", err);
  }
}

/**
 * Check whether a queued item's cutoff has already elapsed in Asia/Kolkata (IST) timezone.
 */
export function isQueuedItemCutoffPassed(item: { dateStr: string; cutoffTime24h: string }): boolean {
  try {
    const istFormatter = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = istFormatter.formatToParts(new Date());
    const getVal = (type: string) => parts.find((p) => p.type === type)?.value || "";
    const todayIST = `${getVal("year")}-${getVal("month")}-${getVal("day")}`;

    // Past date -> already elapsed
    if (item.dateStr < todayIST) return true;
    // Future date -> not elapsed
    if (item.dateStr > todayIST) return false;

    // Today in IST -> compare cutoff minutes with current IST minutes
    const currentHour = parseInt(getVal("hour"), 10);
    const currentMinute = parseInt(getVal("minute"), 10);
    const currentTotalMinutes = currentHour * 60 + currentMinute;

    const [cutoffH, cutoffM] = item.cutoffTime24h.split(":").map(Number);
    const cutoffTotalMinutes = cutoffH * 60 + cutoffM;

    return currentTotalMinutes >= cutoffTotalMinutes;
  } catch {
    return false;
  }
}

/**
 * Replay all pending offline skips once online, discarding any stale actions whose cutoff elapsed
 */
export async function syncPendingSkips(
  toggleHandler: (params: {
    mealEntryId: string;
    currentStatus: "expected" | "skipped";
    cutoffTime24h: string;
    dateStr: string;
  }) => Promise<{ success: boolean; message?: string }>,
  onExpired?: (item: PendingSkipItem, message: string) => void
): Promise<{ syncedCount: number; expiredCount: number }> {
  if (typeof window === "undefined" || !navigator.onLine) {
    return { syncedCount: 0, expiredCount: 0 };
  }

  const pending = getPendingSkips();
  if (pending.length === 0) return { syncedCount: 0, expiredCount: 0 };

  let synced = 0;
  let expired = 0;

  for (const item of pending) {
    // 1. Client-side cutoff pre-check against Asia/Kolkata time
    if (isQueuedItemCutoffPassed(item)) {
      removePendingSkip(item.id);
      expired++;
      const noticeMsg = `Offline skip for ${item.cutoffTime24h} on ${item.dateStr} could not be applied because the cutoff time passed while disconnected.`;
      if (onExpired) {
        onExpired(item, noticeMsg);
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("messkhata:offline-skip-expired", {
            detail: { item, message: noticeMsg },
          })
        );
      }
      continue;
    }

    try {
      const res = await toggleHandler({
        mealEntryId: item.mealEntryId,
        currentStatus: item.currentStatus,
        cutoffTime24h: item.cutoffTime24h,
        dateStr: item.dateStr,
      });

      if (res.success) {
        removePendingSkip(item.id);
        synced++;
      } else if (res.message && res.message.toLowerCase().includes("cutoff")) {
        // 2. Server rejected because cutoff passed while offline / in-flight -> prune immediately
        removePendingSkip(item.id);
        expired++;
        const noticeMsg = `Offline skip could not be applied because the cutoff time passed while disconnected.`;
        if (onExpired) {
          onExpired(item, noticeMsg);
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("messkhata:offline-skip-expired", {
              detail: { item, message: noticeMsg },
            })
          );
        }
      }
    } catch {
      // Retain in queue for next sync retry on transient network errors
    }
  }

  return { syncedCount: synced, expiredCount: expired };
}
