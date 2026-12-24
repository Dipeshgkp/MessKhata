import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal(): Record<string, string> {
  const envPath = path.join(process.cwd(), ".env.local");
  const env: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return env;
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const idx = line.indexOf("=");
    if (idx > 0) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, "");
      env[k] = v;
    }
  }
  return env;
}

function summarizeMs(runs: number[], totalItems?: number) {
  const sorted = [...runs].sort((a, b) => a - b);
  const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  const median = sorted[Math.floor(sorted.length / 2)];
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
  return {
    minMs: Number(sorted[0].toFixed(2)),
    avgMs: Number(avg.toFixed(2)),
    medianMs: Number(median.toFixed(2)),
    p95Ms: Number(p95.toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
    ...(totalItems && avg > 0 ? { throughputReqPerSec: Math.round((totalItems / avg) * 1000) } : {}),
  };
}

async function benchHttpEndpoint(url: string, options?: RequestInit, sequentialRuns = 15) {
  // Warm-up (2 calls)
  for (let i = 0; i < 2; i++) {
    await fetch(url, options);
  }

  const latencies: number[] = [];
  let errors = 0;
  let lastStatus = 0;

  for (let i = 0; i < sequentialRuns; i++) {
    const t0 = performance.now();
    try {
      const res = await fetch(url, options);
      await res.arrayBuffer();
      lastStatus = res.status;
      if (res.status >= 500) errors++;
    } catch {
      errors++;
    }
    latencies.push(performance.now() - t0);
  }

  // Concurrency tests: 10, 25, 50 simultaneous requests
  const concurrencyResults: Record<string, any> = {};
  for (const concurrency of [10, 25, 50]) {
    const t0 = performance.now();
    let cErrors = 0;
    const reqLatencies: number[] = [];

    await Promise.all(
      Array.from({ length: concurrency }, async () => {
        const rt0 = performance.now();
        try {
          const res = await fetch(url, options);
          await res.arrayBuffer();
          if (res.status >= 500) cErrors++;
        } catch {
          cErrors++;
        }
        reqLatencies.push(performance.now() - rt0);
      })
    );

    const wallMs = performance.now() - t0;
    concurrencyResults[`c${concurrency}`] = {
      concurrency,
      wallTimeMs: Number(wallMs.toFixed(2)),
      throughputReqPerSec: Number(((concurrency / wallMs) * 1000).toFixed(1)),
      errorRatePct: Number(((cErrors / concurrency) * 100).toFixed(2)),
      perRequest: summarizeMs(reqLatencies),
    };
  }

  return {
    statusObserved: lastStatus,
    sequentialRuns,
    errorCount: errors,
    sequentialLatency: summarizeMs(latencies),
    concurrency: concurrencyResults,
  };
}

async function main() {
  const BASE_URL = "http://localhost:3001";
  const env = loadEnvLocal();

  console.log("Running HTTP Production Benchmarks against", BASE_URL);
  const healthBench = await benchHttpEndpoint(`${BASE_URL}/api/health`);
  const landingBench = await benchHttpEndpoint(`${BASE_URL}/?landing=true`, undefined, 10);
  const authRedirectBench = await benchHttpEndpoint(`${BASE_URL}/owner/kitchen`, { redirect: "manual" }, 15);

  // Supabase DB Query Benchmarks (read-only)
  let dbBench: Record<string, any> = { status: "NOT VERIFIED (missing env)" };
  if (env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const runDbQueryBench = async (fn: () => Promise<any>) => {
      await fn(); // warm-up
      const runs: number[] = [];
      let rowCount = 0;
      for (let i = 0; i < 5; i++) {
        const t0 = performance.now();
        const res = await fn();
        runs.push(performance.now() - t0);
        rowCount = Array.isArray(res.data) ? res.data.length : 0;
      }
      return { rowCount, latency: summarizeMs(runs) };
    };

    const messesRes = await admin.from("messes").select("id").limit(1);
    const sampleMessId = messesRes.data?.[0]?.id;

    const publicDiscoveryQuery = await runDbQueryBench(async () =>
      admin.from("messes").select("id, name, slug, area_landmark, diet_type").eq("is_public", true).eq("is_published", true)
    );

    const mealEntriesIndexedQuery = sampleMessId
      ? await runDbQueryBench(async () =>
          admin.from("meal_entries").select("id, status, portion_type_id, price_paise_snapshot").eq("mess_id", sampleMessId).limit(500)
        )
      : { status: "No sample mess" };

    const membershipsIndexedQuery = sampleMessId
      ? await runDbQueryBench(async () =>
          admin.from("memberships").select("id, status, plan_id").eq("mess_id", sampleMessId).eq("status", "approved")
        )
      : { status: "No sample mess" };

    // RLS Verification
    const anonMealCheck = await anon.from("meal_entries").select("id").limit(5);
    const anonLedgerCheck = await anon.from("ledger_entries").select("id").limit(5);

    dbBench = {
      publicDiscoveryQuery,
      mealEntriesIndexedQuery,
      membershipsIndexedQuery,
      rlsIsolationCheck: {
        anonMealRowsReturned: anonMealCheck.data?.length ?? 0,
        anonLedgerRowsReturned: anonLedgerCheck.data?.length ?? 0,
      },
    };
  }

  const output = {
    timestamp: new Date().toISOString(),
    serverMode: "next start (production)",
    http: {
      health: healthBench,
      ssrLandingDiscovery: landingBench,
      middlewareAuthRedirect: authRedirectBench,
    },
    database: dbBench,
  };

  const outDir = path.join(process.cwd(), "scripts", "benchmarks", "results");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "http-db-results.json");
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
  console.log("HTTP & DB Benchmark Results:");
  console.log(JSON.stringify(output, null, 2));
}

main().catch((err) => {
  console.error("Benchmark error:", err);
  process.exit(1);
});
