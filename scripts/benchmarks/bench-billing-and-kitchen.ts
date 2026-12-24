import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import {
  calculatePayPerMeal,
  calculateFlatPlanBilling,
  calculateKhataBalance,
  MealBillingRecord,
  LedgerItem,
} from "../../lib/domain/billing";
import { generateRollingMealEntries, SlotConfig } from "../../lib/domain/attendance";
import { calculateKitchenKPIs, KitchenMealRecord } from "../../lib/domain/kitchen";

interface Stats {
  minMs: number;
  avgMs: number;
  medianMs: number;
  p95Ms: number;
  maxMs: number;
  runsMs: number[];
  throughputPerSec: number;
  peakHeapDeltaMB: number;
  avgCpuMs: number;
}

function computeStats(runsMs: number[], itemCount: number, heapDeltasMB: number[], cpuMsList: number[]): Stats {
  const sorted = [...runsMs].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const avgMs = sum / sorted.length;
  const medianMs = sorted[Math.floor(sorted.length / 2)];
  const p95Idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  const p95Ms = sorted[p95Idx];
  const minMs = sorted[0];
  const maxMs = sorted[sorted.length - 1];
  const throughputPerSec = avgMs > 0 ? Math.round((itemCount / avgMs) * 1000) : 0;
  const peakHeapDeltaMB = Math.max(...heapDeltasMB);
  const avgCpuMs = cpuMsList.reduce((a, b) => a + b, 0) / cpuMsList.length;

  return {
    minMs: Number(minMs.toFixed(3)),
    avgMs: Number(avgMs.toFixed(3)),
    medianMs: Number(medianMs.toFixed(3)),
    p95Ms: Number(p95Ms.toFixed(3)),
    maxMs: Number(maxMs.toFixed(3)),
    runsMs: runsMs.map((r) => Number(r.toFixed(3))),
    throughputPerSec,
    peakHeapDeltaMB: Number(peakHeapDeltaMB.toFixed(3)),
    avgCpuMs: Number(avgCpuMs.toFixed(3)),
  };
}

function buildSyntheticStudents(studentCount: number) {
  const students: Array<{
    id: string;
    planType: "pay_per_meal" | "monthly";
    meals: MealBillingRecord[];
    ledger: LedgerItem[];
    expectedTotalPaise: number;
    kitchenRecord: KitchenMealRecord;
  }> = [];

  for (let i = 0; i < studentCount; i++) {
    const isMonthly = i % 2 === 1;
    const meals: MealBillingRecord[] = [];
    let expectedPpmPaise = 0;

    // 30 days * 2 slots = 60 meals per student
    for (let d = 0; d < 30; d++) {
      for (let s = 0; s < 2; s++) {
        const idx = d * 2 + s;
        const isSkipped = idx % 10 === 0; // 6 skipped
        const isSpecial = !isSkipped && idx % 15 === 1; // special days
        const pricePaise = s === 0 ? 6000 : 8000;
        const specialPrice = isSpecial ? 12000 : undefined;
        const status = isSkipped ? "skipped" : "eaten";

        if (!isSkipped) {
          expectedPpmPaise += specialPrice ?? pricePaise;
        }

        meals.push({
          id: `m-${i}-${d}-${s}`,
          date: `2026-11-${String(d + 1).padStart(2, "0")}`,
          slotName: s === 0 ? "Lunch" : "Dinner",
          pricePaise,
          status,
          isSpecialMeal: isSpecial,
          specialMealPricePaise: specialPrice,
        });
      }
    }

    // Monthly flat: cyclePrice 420000 paise, 30 days, active 20 days if i % 4 === 1 (mid-month proration)
    const activeDays = i % 4 === 1 ? 20 : 30;
    const pausedDays = i % 8 === 3 ? 2 : 0;
    const skipsBeforeCutoff = 6; // capped at 5 * 5000 = 25000
    const dailyRate = Math.round(420000 / 30); // 14000
    const baseCharge = activeDays === 30 ? 420000 : Math.round(dailyRate * activeDays);
    const pauseDed = Math.round(dailyRate * pausedDays);
    const skipCredit = 5 * 5000;
    const expectedMonthlyNet = Math.max(0, baseCharge - pauseDed - skipCredit);

    const expectedCharge = isMonthly ? expectedMonthlyNet : expectedPpmPaise;
    const paymentPaise = 100000; // ₹1,000 paid

    const ledger: LedgerItem[] = [
      { id: `l1-${i}`, membershipId: `mem-${i}`, type: "charge", amountPaise: expectedCharge, date: "2026-11-30" },
      { id: `l2-${i}`, membershipId: `mem-${i}`, type: "payment", amountPaise: paymentPaise, date: "2026-11-15", method: "upi" },
    ];

    const kitchenStatus = i % 5 === 0 ? "skipped" : i % 3 === 0 ? "eaten" : "expected";
    const kitchenRecord: KitchenMealRecord = {
      id: `k-${i}`,
      name: `Student ${i}`,
      status: kitchenStatus,
      portion: i % 2 === 0 ? "FULL" : "HALF",
      specialChoice: i % 7 === 0 ? "paneer" : i % 11 === 0 ? "chicken" : null,
      pricePaise: i % 2 === 0 ? 8000 : 6000,
    };

    students.push({
      id: `mem-${i}`,
      planType: isMonthly ? "monthly" : "pay_per_meal",
      meals,
      ledger,
      expectedTotalPaise: expectedCharge - paymentPaise,
      kitchenRecord,
    });
  }

  return students;
}

function runBenchmark() {
  const workloads = [100, 500, 1000, 5000];
  const MEASURED_RUNS = 5;

  const slots: SlotConfig[] = [
    { id: "slot-lunch", name: "Lunch", openWeekdays: [0, 1, 2, 3, 4, 5, 6], defaultPortionTypeId: "p-full", defaultPricePaise: 8000 },
    { id: "slot-dinner", name: "Dinner", openWeekdays: [0, 1, 2, 3, 4, 5, 6], defaultPortionTypeId: "p-half", defaultPricePaise: 6000 },
  ];

  const results: Record<string, any> = {
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    workloads: {},
  };

  for (const count of workloads) {
    console.log(`\n=== Benchmarking Workload: ${count} Simulated Students (${count * 60} meal records) ===`);
    const dataset = buildSyntheticStudents(count);
    const kitchenRecords = dataset.map((d) => d.kitchenRecord);

    // 1. Billing Generation Benchmark (Warm-up + 5 runs)
    let billingExactMatches = 0;
    const runBillingPass = () => {
      let matches = 0;
      for (let i = 0; i < dataset.length; i++) {
        const s = dataset[i];
        let chargePaise = 0;
        if (s.planType === "pay_per_meal") {
          const ppm = calculatePayPerMeal(s.meals, { countOnlyMarkedEaten: true });
          chargePaise = ppm.totalPaise;
        } else {
          const activeDays = i % 4 === 1 ? 20 : 30;
          const pausedDays = i % 8 === 3 ? 2 : 0;
          const flat = calculateFlatPlanBilling({
            cycleType: "monthly",
            cyclePricePaise: 420000,
            cycleDays: 30,
            activeDaysInCycle: activeDays,
            pausedDaysInCycle: pausedDays,
            skipsBeforeCutoffCount: 6,
            skipRule: { enabled: true, creditPerSkipPaise: 5000, maxSkipsPerCycle: 5 },
            billingCycleType: "calendar_first",
          });
          chargePaise = flat.netChargePaise;
        }
        const khata = calculateKhataBalance([
          { id: `c-${i}`, membershipId: s.id, type: "charge", amountPaise: chargePaise, date: "2026-11-30" },
          s.ledger[1],
        ]);
        if (khata.balancePaise === s.expectedTotalPaise) {
          matches++;
        }
      }
      return matches;
    };

    // Warm-up
    runBillingPass();

    const billingRunsMs: number[] = [];
    const billingHeapMB: number[] = [];
    const billingCpuMs: number[] = [];
    for (let r = 0; r < MEASURED_RUNS; r++) {
      const memBefore = process.memoryUsage().heapUsed;
      const cpuBefore = process.cpuUsage();
      const t0 = performance.now();
      billingExactMatches = runBillingPass();
      const t1 = performance.now();
      const cpuAfter = process.cpuUsage(cpuBefore);
      const memAfter = process.memoryUsage().heapUsed;
      billingRunsMs.push(t1 - t0);
      billingHeapMB.push(Math.max(0, (memAfter - memBefore) / (1024 * 1024)));
      billingCpuMs.push((cpuAfter.user + cpuAfter.system) / 1000);
    }
    const billingStats = computeStats(billingRunsMs, count, billingHeapMB, billingCpuMs);

    // 2. Rolling 14-Day Attendance Generation Benchmark
    const runAttendancePass = () => {
      let generatedTotal = 0;
      for (let i = 0; i < count; i++) {
        const entries = generateRollingMealEntries({
          messId: "bench-mess",
          membershipId: `mem-${i}`,
          startDateStr: "2026-11-01",
          daysAhead: 14,
          slots,
          holidays: [{ date: "2026-11-04", slotId: null }],
          pauses: i % 10 === 0 ? [{ fromDate: "2026-11-07", toDate: "2026-11-09" }] : [],
        });
        generatedTotal += entries.length;
      }
      return generatedTotal;
    };
    runAttendancePass(); // warm-up

    const attRunsMs: number[] = [];
    const attHeapMB: number[] = [];
    const attCpuMs: number[] = [];
    let totalGeneratedEntries = 0;
    for (let r = 0; r < MEASURED_RUNS; r++) {
      const memBefore = process.memoryUsage().heapUsed;
      const cpuBefore = process.cpuUsage();
      const t0 = performance.now();
      totalGeneratedEntries = runAttendancePass();
      const t1 = performance.now();
      const cpuAfter = process.cpuUsage(cpuBefore);
      const memAfter = process.memoryUsage().heapUsed;
      attRunsMs.push(t1 - t0);
      attHeapMB.push(Math.max(0, (memAfter - memBefore) / (1024 * 1024)));
      attCpuMs.push((cpuAfter.user + cpuAfter.system) / 1000);
    }
    const attendanceStats = computeStats(attRunsMs, totalGeneratedEntries, attHeapMB, attCpuMs);

    // 3. Kitchen KPI Aggregation Benchmark
    calculateKitchenKPIs(kitchenRecords); // warm-up
    const kitRunsMs: number[] = [];
    const kitHeapMB: number[] = [];
    const kitCpuMs: number[] = [];
    let lastKpi: any = null;
    for (let r = 0; r < MEASURED_RUNS; r++) {
      const memBefore = process.memoryUsage().heapUsed;
      const cpuBefore = process.cpuUsage();
      const t0 = performance.now();
      lastKpi = calculateKitchenKPIs(kitchenRecords);
      const t1 = performance.now();
      const cpuAfter = process.cpuUsage(cpuBefore);
      const memAfter = process.memoryUsage().heapUsed;
      kitRunsMs.push(t1 - t0);
      kitHeapMB.push(Math.max(0, (memAfter - memBefore) / (1024 * 1024)));
      kitCpuMs.push((cpuAfter.user + cpuAfter.system) / 1000);
    }
    const kitchenStats = computeStats(kitRunsMs, count, kitHeapMB, kitCpuMs);

    results.workloads[count] = {
      studentCount: count,
      mealRecordsProcessed: count * 60,
      billingAccuracyMatched: `${billingExactMatches}/${count}`,
      billingAccuracyPct: Number(((billingExactMatches / count) * 100).toFixed(2)),
      billingStats,
      rollingAttendanceEntriesGenerated: totalGeneratedEntries,
      attendanceStats,
      kitchenKPIsSummary: {
        totalPlatesToCook: lastKpi.totalPlatesToCook,
        skippedPlates: lastKpi.skippedPlates,
        paneerPlates: lastKpi.paneerPlates,
        chickenPlates: lastKpi.chickenPlates,
      },
      kitchenStats,
    };

    console.log(
      `  Billing (${count} students, ${count * 60} meals): avg=${billingStats.avgMs}ms, p95=${billingStats.p95Ms}ms, accuracy=${billingExactMatches}/${count}`
    );
    console.log(
      `  Rolling Attendance (${totalGeneratedEntries} entries): avg=${attendanceStats.avgMs}ms, p95=${attendanceStats.p95Ms}ms`
    );
    console.log(
      `  Kitchen KPI (${count} records): avg=${kitchenStats.avgMs}ms, p95=${kitchenStats.p95Ms}ms`
    );
  }

  const outDir = path.join(process.cwd(), "scripts", "benchmarks", "results");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "billing-kitchen-results.json");
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
  console.log(`\nSaved raw results to ${outPath}`);
}

runBenchmark();
