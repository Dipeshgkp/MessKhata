import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import { getMealCutoffStatus } from "../../lib/domain/cutoff";
import {
  checkOtpRateLimit,
  checkJoinRequestRateLimit,
  verifyServerCutoffNotPassed,
} from "../../lib/security/rateLimit";
import {
  enqueueOfflineSkip,
  getPendingSkips,
  clearPendingSkips,
  syncPendingSkips,
} from "../../lib/offline/skipQueue";

// Minimal isolated browser global mocks for offline queue benchmarking
function setupBrowserMocks() {
  const store = new Map<string, string>();
  const dispatchedEvents: Array<{ type: string; detail: any }> = [];
  (globalThis as any).window = {
    dispatchEvent: (ev: any) => {
      dispatchedEvents.push({ type: ev.type, detail: ev.detail });
    },
  };
  (globalThis as any).CustomEvent = class {
    type: string;
    detail: any;
    constructor(type: string, init?: { detail?: any }) {
      this.type = type;
      this.detail = init?.detail;
    }
  };
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  };
  Object.defineProperty(globalThis, "navigator", {
    value: { onLine: true },
    configurable: true,
  });
  return { dispatchedEvents };
}

function summarize(runsMs: number[], opsPerRun: number) {
  const sorted = [...runsMs].sort((a, b) => a - b);
  const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  const median = sorted[Math.floor(sorted.length / 2)];
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
  return {
    minMs: Number(sorted[0].toFixed(3)),
    avgMs: Number(avg.toFixed(3)),
    medianMs: Number(median.toFixed(3)),
    p95Ms: Number(p95.toFixed(3)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(3)),
    opsPerSec: avg > 0 ? Math.round((opsPerRun / avg) * 1000) : 0,
    runsMs: runsMs.map((r) => Number(r.toFixed(3))),
  };
}

async function runBench() {
  const { dispatchedEvents } = setupBrowserMocks();
  const MEASURED_RUNS = 5;

  // 1. Cutoff Evaluation Throughput (1,000 calls per run)
  const CUTOFF_CALLS = 1000;
  for (let i = 0; i < 100; i++) {
    getMealCutoffStatus("18:00", undefined, "2026-12-22", false);
  }
  const cutoffRuns: number[] = [];
  for (let r = 0; r < MEASURED_RUNS; r++) {
    const t0 = performance.now();
    for (let i = 0; i < CUTOFF_CALLS; i++) {
      getMealCutoffStatus("18:00", undefined, "2026-12-22", i % 2 === 0);
    }
    cutoffRuns.push(performance.now() - t0);
  }

  // 2. Server Cutoff Verification Throughput (1,000 calls per run)
  for (let i = 0; i < 100; i++) {
    verifyServerCutoffNotPassed({ cutoffTime24h: "18:00", dateStr: "2026-12-22" });
  }
  const serverCutoffRuns: number[] = [];
  for (let r = 0; r < MEASURED_RUNS; r++) {
    const t0 = performance.now();
    for (let i = 0; i < CUTOFF_CALLS; i++) {
      verifyServerCutoffNotPassed({ cutoffTime24h: "18:00", dateStr: "2026-12-22" });
    }
    serverCutoffRuns.push(performance.now() - t0);
  }

  // 3. Sliding-Window Rate Limiter Throughput & Accuracy (5,000 checks per run)
  const RL_CALLS = 5000;
  let blockedCount = 0;
  let allowedCount = 0;
  const rlRuns: number[] = [];
  for (let r = 0; r < MEASURED_RUNS; r++) {
    allowedCount = 0;
    blockedCount = 0;
    const t0 = performance.now();
    for (let i = 0; i < RL_CALLS; i++) {
      // 1,000 unique users each making 5+ attempts (limit is 5 per 15 min)
      const res = checkJoinRequestRateLimit(`bench-run-${r}-user-${i % 800}`);
      if (res.allowed) allowedCount++;
      else blockedCount++;
    }
    rlRuns.push(performance.now() - t0);
  }
  // Verify OTP rate limit cooldown check
  const otp1 = checkOtpRateLimit("bench-otp@example.com");
  const otp2 = checkOtpRateLimit("bench-otp@example.com");

  // 4. Offline Skip Queue Synchronization & Stale Pruning Benchmark (200 queued items: 100 expired, 100 future)
  const QUEUE_SIZE = 200;
  const offlineRuns: number[] = [];
  let lastSyncResult = { syncedCount: 0, expiredCount: 0 };
  for (let r = 0; r < MEASURED_RUNS; r++) {
    clearPendingSkips();
    dispatchedEvents.length = 0;
    for (let i = 0; i < QUEUE_SIZE; i++) {
      enqueueOfflineSkip({
        mealEntryId: `entry-${i}`,
        currentStatus: "expected",
        cutoffTime24h: "10:30",
        // 100 past dates (expired), 100 future dates (valid)
        dateStr: i < 100 ? "2020-01-01" : "2099-12-31",
      });
    }
    const t0 = performance.now();
    lastSyncResult = await syncPendingSkips(async () => ({ success: true }));
    offlineRuns.push(performance.now() - t0);
  }
  const remainingAfterSync = getPendingSkips().length;
  clearPendingSkips();

  const report = {
    timestamp: new Date().toISOString(),
    cutoffEval1000Calls: summarize(cutoffRuns, CUTOFF_CALLS),
    serverCutoffEval1000Calls: summarize(serverCutoffRuns, CUTOFF_CALLS),
    rateLimiter5000Checks: {
      ...summarize(rlRuns, RL_CALLS),
      lastRunAllowed: allowedCount,
      lastRunBlocked: blockedCount,
      otpFirstAllowed: otp1.allowed,
      otpCooldownBlocked: !otp2.allowed,
    },
    offlineQueueSync200Items: {
      ...summarize(offlineRuns, QUEUE_SIZE),
      lastSyncResult,
      remainingInQueueAfterSync: remainingAfterSync,
      expiredEventsDispatched: dispatchedEvents.length,
    },
  };

  const outDir = path.join(process.cwd(), "scripts", "benchmarks", "results");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "cutoff-offline-results.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log("Cutoff, Rate-Limiter & Offline Queue Benchmark Results:");
  console.log(JSON.stringify(report, null, 2));
}

runBench();
