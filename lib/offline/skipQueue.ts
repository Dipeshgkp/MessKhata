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

/**
 * Replay all pending offline skips once online
 */
export async function syncPendingSkips(
  toggleHandler: (params: {
    mealEntryId: string;
    currentStatus: "expected" | "skipped";
    cutoffTime24h: string;
    dateStr: string;
  }) => Promise<{ success: boolean }>
): Promise<{ syncedCount: number }> {
  if (typeof window === "undefined" || !navigator.onLine) {
    return { syncedCount: 0 };
  }

  const pending = getPendingSkips();
  if (pending.length === 0) return { syncedCount: 0 };

  let synced = 0;
  for (const item of pending) {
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
      }
    } catch {
      // Keep in queue for next sync retry
    }
  }

  return { syncedCount: synced };
}
