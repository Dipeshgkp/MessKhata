import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { calculateKhataBalance, LedgerItem } from "@/lib/domain/billing";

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
        cronSecretHeader === configuredSecret)) ||
    (process.env.NODE_ENV === "development" &&
      (!configuredSecret || authHeader === `Bearer messkhata_cron_secret_2026`));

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
      .select("id, mess_id, customer_id, plan_id, status")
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

    // 5. Automated 1st-of-the-Month Bill Finalization & Payment Prompts
    const [curY, curM, curD] = todayIST.split("-").map(Number);
    const isFirstDayOfMonth =
      curD === 1 || request.nextUrl.searchParams.get("force_month_end") === "true";
    results.isFirstDayOfMonth = isFirstDayOfMonth;

    if (isFirstDayOfMonth && memberships && memberships.length > 0) {
      // Determine previous month period (e.g., if today is Dec 1, billing period is 2026-11)
      const prevDate = new Date(Date.UTC(curY, curM - 2, 1));
      const prevYear = prevDate.getUTCFullYear();
      const prevMonthNum = (prevDate.getUTCMonth() + 1).toString().padStart(2, "0");
      const periodParam = request.nextUrl.searchParams.get("period");
      const billingPeriod = periodParam || `${prevYear}-${prevMonthNum}`;
      results.billingPeriod = billingPeriod;

      const [bY, bM] = billingPeriod.split("-").map(Number);
      const bDate = new Date(Date.UTC(bY, bM - 1, 1));
      const billingMonthName = new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(bDate);

      const ownerBillsSummary: Record<string, { count: number; grandTotal: number }> = {};

      for (const mem of (memberships as any[])) {
        try {
          // Fetch all ledger entries for this membership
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

          // Calculate khata balance
          const khata = calculateKhataBalance(ledgerItems);

          if (khata.balancePaise > 0) {
            const totalDueRupees = Math.round(khata.balancePaise / 100);

            // Idempotency: verify no notification already exists for this member and period
            const { data: existingNotif } = await admin
              .from("notifications")
              .select("id")
              .eq("user_id", mem.customer_id)
              .eq("type", "monthly_bill_due")
              .eq("payload->>period", billingPeriod)
              .limit(1);

            if (!existingNotif || existingNotif.length === 0) {
              const { error: notifErr } = await admin.from("notifications").insert({
                user_id: mem.customer_id,
                mess_id: mem.mess_id,
                type: "monthly_bill_due",
                title: "Monthly Mess Bill Ready",
                body: `Your bill for ${billingMonthName} is ₹${totalDueRupees}. Please pay and submit confirmation.`,
                payload: {
                  period: billingPeriod,
                  monthName: billingMonthName,
                  totalDue: totalDueRupees,
                  totalDuePaise: khata.balancePaise,
                  messId: mem.mess_id,
                  action_url: "/customer/passbook",
                  message: `Your bill for ${billingMonthName} is ₹${totalDueRupees}. Please pay and submit confirmation.`,
                },
                read_at: null,
              });

              if (!notifErr) {
                results.studentBillsGeneratedCount++;

                if (!ownerBillsSummary[mem.mess_id]) {
                  ownerBillsSummary[mem.mess_id] = { count: 0, grandTotal: 0 };
                }
                ownerBillsSummary[mem.mess_id].count++;
                ownerBillsSummary[mem.mess_id].grandTotal += totalDueRupees;
              }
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
            const { data: existingOwnerNotif } = await admin
              .from("notifications")
              .select("id")
              .eq("user_id", messData.owner_id)
              .eq("type", "monthly_bills_generated")
              .eq("payload->>period", billingPeriod)
              .limit(1);

            if (!existingOwnerNotif || existingOwnerNotif.length === 0) {
              const { error: ownerNotifErr } = await admin.from("notifications").insert({
                user_id: messData.owner_id,
                mess_id: messId,
                type: "monthly_bills_generated",
                title: "Monthly Bills Ready",
                body: `${summary.count} student monthly bills totaling ₹${summary.grandTotal} are ready for collection.`,
                payload: {
                  period: billingPeriod,
                  monthName: billingMonthName,
                  count: summary.count,
                  grandTotal: summary.grandTotal,
                  messId,
                  action_url: "/owner/dues",
                  message: `${summary.count} student monthly bills totaling ₹${summary.grandTotal} are ready for collection.`,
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
