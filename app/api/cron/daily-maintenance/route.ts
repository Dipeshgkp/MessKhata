import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { calculateKhataBalance, LedgerItem } from "@/lib/domain/billing";
import { addOneMonthClampedIST, addDaysIST } from "@/lib/utils/date";

function subtractOneMonthClampedIST(dateStr: string): string {
  const [yearStr, monthStr, dayStr] = dateStr.split("-");
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);

  month -= 1;
  if (month < 1) {
    month = 12;
    year -= 1;
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(day, daysInMonth);
  return `${year}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

function formatCycleDateRange(startDateStr: string, endDateStr: string): string {
  try {
    const sDate = new Date(`${startDateStr}T12:00:00+05:30`);
    const eDate = new Date(`${endDateStr}T12:00:00+05:30`);
    const sFormatted = new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    }).format(sDate);
    const eFormatted = new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    }).format(eDate);
    return `${sFormatted} – ${eFormatted}`;
  } catch {
    return `${startDateStr} to ${endDateStr}`;
  }
}

/**
 * Daily Maintenance & Rolling 14-Day Attendance Generator + Nightly Ledger Job
 * Triggered nightly at 00:05 IST via Supabase Cron / Vercel Cron
 * Security: Validates CRON_SECRET authorization header
 */
export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}

async function handleCron(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecretHeader = request.headers.get("x-cron-secret");
  const querySecret =
    request.nextUrl.searchParams.get("key") ||
    request.nextUrl.searchParams.get("secret");
  const configuredSecret = process.env.CRON_SECRET;

  if (process.env.NODE_ENV === "production" && !configuredSecret) {
    return NextResponse.json(
      { success: false, error: "CRON_SECRET is not configured on the production server" },
      { status: 500 }
    );
  }

  const isAuthorized =
    (configuredSecret &&
      (authHeader === `Bearer ${configuredSecret}` ||
        cronSecretHeader === configuredSecret ||
        querySecret === configuredSecret)) ||
    (process.env.NODE_ENV === "development" &&
      (!configuredSecret ||
        authHeader === `Bearer messkhata_cron_secret_2026` ||
        querySecret === "messkhata_cron_secret_2026"));

  if (!isAuthorized) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Invalid or missing CRON_SECRET" },
      { status: 401 }
    );
  }

  const startTime = Date.now();
  const admin: any = createAdminClient();
  const todayIST = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const results = {
    timestamp: new Date().toISOString(),
    todayIST,
    extendedMembershipsCount: 0,
    generatedChargesCount: 0,
    generatedCreditsCount: 0,
    isFirstDayOfMonth: false,
    billingPeriod: null as string | null,
    studentBillsGeneratedCount: 0,
    ownerSummariesGeneratedCount: 0,
    errors: [] as string[],
  };

  try {
    // 1. Fetch all approved active memberships across all messes
    const { data: memberships, error: memError } = await admin
      .from("memberships")
      .select("id, mess_id, customer_id, plan_id, status, start_date, next_billing_date, last_billed_period_key, messes(id, billing_cycle_type, owner_id, name)")
      .eq("status", "approved");

    if (memError) {
      results.errors.push(`Failed to fetch memberships: ${memError.message}`);
    } else if (memberships) {
      // 2. Extend rolling 14-day expected meals window for each active member
      for (const mem of (memberships as any[])) {
        try {
          const { error: rpcError } = await admin.rpc(
            "generate_membership_meal_entries",
            {
              target_membership_id: mem.id,
              days_ahead: 14,
            }
          );
          if (rpcError) {
            results.errors.push(`RPC error for membership ${mem.id}: ${rpcError.message}`);
          } else {
            results.extendedMembershipsCount++;
          }
        } catch (rpcEx: any) {
          results.errors.push(`Exception calling RPC for ${mem.id}: ${rpcEx.message}`);
        }
      }
    }

    // 3. Automated Nightly Ledger Generation (Charges for consumed meals & skip credits)
    // Find all eaten meals from yesterday/today that have not yet been posted to ledger_entries
    const { data: eatenMeals, error: eatenError } = await admin
      .from("meal_entries")
      .select("id, membership_id, mess_id, date, price_paise_snapshot, override_note, status")
      .eq("date", todayIST)
      .eq("status", "eaten");

    if (!eatenError && eatenMeals && eatenMeals.length > 0) {
      for (const meal of (eatenMeals as any[])) {
        if (!meal.membership_id) continue;

        // Idempotency check: verify ledger entry does not already exist for this meal
        const { data: existing } = await admin
          .from("ledger_entries")
          .select("id")
          .eq("membership_id", meal.membership_id)
          .eq("date", meal.date)
          .like("note", `%meal_entry:${meal.id}%`)
          .limit(1);

        if (!existing || existing.length === 0) {
          const { error: insertErr } = await admin.from("ledger_entries").insert({
            membership_id: meal.membership_id,
            type: "charge",
            amount_paise: meal.price_paise_snapshot,
            date: meal.date,
            method: "system",
            note: `Daily Meal Charge [meal_entry:${meal.id}] • ${meal.override_note || "Standard thali consumed"}`,
          });

          if (!insertErr) {
            results.generatedChargesCount++;
          }
        }
      }
    }

    // 4. Nightly Skip Credits for Flat Monthly Packages (Verified skips before cutoff)
    const { data: skippedMeals } = await admin
      .from("meal_entries")
      .select("id, membership_id, date, price_paise_snapshot, override_note")
      .eq("date", todayIST)
      .eq("status", "skipped");

    if (skippedMeals && skippedMeals.length > 0) {
      for (const skip of (skippedMeals as any[])) {
        if (!skip.membership_id) continue;

        const { data: existingCredit } = await admin
          .from("ledger_entries")
          .select("id")
          .eq("membership_id", skip.membership_id)
          .eq("date", skip.date)
          .like("note", `%skip_credit:${skip.id}%`)
          .limit(1);

        if (!existingCredit || existingCredit.length === 0) {
          // Grant skip credit of ₹50 (5,000 paise) for early skips
          const { error: creditErr } = await admin.from("ledger_entries").insert({
            membership_id: skip.membership_id,
            type: "credit",
            amount_paise: 5000,
            date: skip.date,
            method: "system",
            note: `Verified Skip Credit [skip_credit:${skip.id}] • Skipped before cutoff`,
          });

          if (!creditErr) {
            results.generatedCreditsCount++;
          }
        }
      }
    }

    // 5. Automated Dual-Mode Billing & Student Payment Prompts
    const [curY, curM, curD] = todayIST.split("-").map(Number);
    const isFirstDayOfMonth =
      curD === 1 || request.nextUrl.searchParams.get("force_month_end") === "true";
    results.isFirstDayOfMonth = isFirstDayOfMonth;

    // Previous calendar month period
    const prevDate = new Date(Date.UTC(curY, curM - 2, 1));
    const prevYear = prevDate.getUTCFullYear();
    const prevMonthNum = (prevDate.getUTCMonth() + 1).toString().padStart(2, "0");
    const periodParam = request.nextUrl.searchParams.get("period");
    const defaultCalendarPeriod = periodParam || `${prevYear}-${prevMonthNum}`;
    results.billingPeriod = defaultCalendarPeriod;

    const [bY, bM] = defaultCalendarPeriod.split("-").map(Number);
    const bDate = new Date(Date.UTC(bY, bM - 1, 1));
    const defaultMonthName = new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(bDate);

    const ownerBillsSummary: Record<string, { count: number; grandTotal: number; periodKey: string; periodLabel: string }> = {};

    if (memberships && memberships.length > 0) {
      for (const mem of (memberships as any[])) {
        try {
          const mess = mem.messes;
          const billingCycleType = mess?.billing_cycle_type || "calendar_first";

          let shouldProcessBill = false;
          let periodKey = "";
          let periodLabel = "";
          let notificationBody = "";
          let nextBillingDateToSet: string | null = null;

          if (billingCycleType === "calendar_first") {
            // Mode A: 1st of every month
            if (!isFirstDayOfMonth) continue;

            periodKey = defaultCalendarPeriod;
            periodLabel = defaultMonthName;
            shouldProcessBill = true;
          } else if (billingCycleType === "joining_anniversary") {
            // Mode B: 1 month from joining date
            let nextBillingDate = mem.next_billing_date;
            if (!nextBillingDate) {
              const baseDate = mem.start_date || todayIST;
              nextBillingDate = addOneMonthClampedIST(baseDate);
              await admin
                .from("memberships")
                .update({ next_billing_date: nextBillingDate })
                .eq("id", mem.id);
            }

            const isDueToday =
              nextBillingDate <= todayIST ||
              request.nextUrl.searchParams.get("force_anniversary") === "true";

            if (!isDueToday) continue;

            // Calculate cycle window: 1 month prior to nextBillingDate up to nextBillingDate - 1 day
            const cycleStart = subtractOneMonthClampedIST(nextBillingDate);
            const cycleEnd = addDaysIST(nextBillingDate, -1);
            periodKey = `${cycleStart}_${cycleEnd}`;
            periodLabel = formatCycleDateRange(cycleStart, cycleEnd);
            nextBillingDateToSet = addOneMonthClampedIST(nextBillingDate);
            shouldProcessBill = true;
          }

          if (!shouldProcessBill) continue;

          // Check idempotency: membership.last_billed_period_key or existing notification
          if (mem.last_billed_period_key === periodKey) {
            if (nextBillingDateToSet && mem.next_billing_date && mem.next_billing_date <= todayIST) {
              await admin
                .from("memberships")
                .update({ next_billing_date: nextBillingDateToSet })
                .eq("id", mem.id);
            }
            continue;
          }

          const { data: existingNotif } = await admin
            .from("notifications")
            .select("id")
            .eq("user_id", mem.customer_id)
            .eq("type", "monthly_bill_due")
            .eq("payload->>period", periodKey)
            .limit(1);

          if (existingNotif && existingNotif.length > 0) {
            if (nextBillingDateToSet) {
              await admin
                .from("memberships")
                .update({
                  last_billed_period_key: periodKey,
                  next_billing_date: nextBillingDateToSet,
                })
                .eq("id", mem.id);
            }
            continue;
          }

          // Fetch ledger entries to compute net balance
          const { data: memberLedger } = await admin
            .from("ledger_entries")
            .select("*")
            .eq("membership_id", mem.id);

          const ledgerItems: LedgerItem[] = (memberLedger || []).map((tx: any) => ({
            id: tx.id,
            membershipId: tx.membership_id,
            type: tx.type,
            amountPaise: tx.amount_paise,
            date: tx.date,
            note: tx.note || "",
            method: tx.method,
            createdAt: tx.created_at,
          }));

          const khata = calculateKhataBalance(ledgerItems);

          if (khata.balancePaise > 0) {
            const totalDueRupees = Math.round(khata.balancePaise / 100);

            if (billingCycleType === "joining_anniversary") {
              notificationBody = `Your 1-month mess cycle (${periodLabel}) is complete. Total due: ₹${totalDueRupees}.`;
            } else {
              notificationBody = `Your bill for ${periodLabel} is ₹${totalDueRupees}. Please pay and submit confirmation.`;
            }

            const { error: notifErr } = await admin.from("notifications").insert({
              user_id: mem.customer_id,
              mess_id: mem.mess_id,
              type: "monthly_bill_due",
              title: "Monthly Mess Bill Ready",
              body: notificationBody,
              payload: {
                period: periodKey,
                periodLabel,
                monthName: periodLabel,
                cycleWindow: periodLabel,
                billingCycleType,
                totalDue: totalDueRupees,
                totalDuePaise: khata.balancePaise,
                messId: mem.mess_id,
                action_url: "/customer/passbook",
                message: notificationBody,
              },
              read_at: null,
            });

            if (!notifErr) {
              results.studentBillsGeneratedCount++;

              if (!ownerBillsSummary[mem.mess_id]) {
                ownerBillsSummary[mem.mess_id] = {
                  count: 0,
                  grandTotal: 0,
                  periodKey,
                  periodLabel,
                };
              }
              ownerBillsSummary[mem.mess_id].count++;
              ownerBillsSummary[mem.mess_id].grandTotal += totalDueRupees;
            }

            const updateMemPayload: Record<string, any> = {
              last_billed_period_key: periodKey,
            };
            if (nextBillingDateToSet) {
              updateMemPayload.next_billing_date = nextBillingDateToSet;
            }
            await admin
              .from("memberships")
              .update(updateMemPayload)
              .eq("id", mem.id);
          } else {
            // Net balance <= 0 (settled or advance): still advance anniversary next_billing_date
            if (nextBillingDateToSet) {
              await admin
                .from("memberships")
                .update({
                  last_billed_period_key: periodKey,
                  next_billing_date: nextBillingDateToSet,
                })
                .eq("id", mem.id);
            }
          }
        } catch (memBillEx: any) {
          results.errors.push(`Error generating bill for membership ${mem.id}: ${memBillEx.message}`);
        }
      }

      // Notify Mess Owners
      for (const [messId, summary] of Object.entries(ownerBillsSummary)) {
        if (summary.count === 0) continue;
        try {
          const { data: messData } = await admin
            .from("messes")
            .select("owner_id, name")
            .eq("id", messId)
            .maybeSingle();

          if (messData?.owner_id) {
            const ownerPeriodKey = `${summary.periodKey}_${todayIST}`;
            const { data: existingOwnerNotif } = await admin
              .from("notifications")
              .select("id")
              .eq("user_id", messData.owner_id)
              .eq("type", "monthly_bills_generated")
              .eq("payload->>period", ownerPeriodKey)
              .limit(1);

            if (!existingOwnerNotif || existingOwnerNotif.length === 0) {
              const bodyMsg = `${summary.count} student monthly bills totaling ₹${summary.grandTotal} are ready for collection (${summary.periodLabel}).`;
              const { error: ownerNotifErr } = await admin.from("notifications").insert({
                user_id: messData.owner_id,
                mess_id: messId,
                type: "monthly_bills_generated",
                title: "Monthly Bills Ready",
                body: bodyMsg,
                payload: {
                  period: ownerPeriodKey,
                  periodLabel: summary.periodLabel,
                  count: summary.count,
                  grandTotal: summary.grandTotal,
                  messId,
                  action_url: "/owner/dues",
                  message: bodyMsg,
                },
                read_at: null,
              });

              if (!ownerNotifErr) {
                results.ownerSummariesGeneratedCount++;
              }
            }
          }
        } catch (ownerNotifEx: any) {
          results.errors.push(`Error notifying owner for mess ${messId}: ${ownerNotifEx.message}`);
        }
      }
    }
  } catch (globalEx: any) {
    results.errors.push(`Global maintenance exception: ${globalEx.message}`);
  }

  const durationMs = Date.now() - startTime;

  return NextResponse.json({
    success: results.errors.length === 0,
    executionTimeMs: durationMs,
    results,
  });
}
