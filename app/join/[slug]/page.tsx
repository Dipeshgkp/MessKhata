import { Suspense } from "react";
import { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatTimeRange12h } from "@/lib/utils/timeFormat";
import { JoinMessClient } from "@/components/join/JoinMessClient";
import { MessJoinSkeleton } from "@/components/join/MessJoinSkeleton";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ code?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const code = sp?.code ? String(sp.code).trim().toUpperCase() : "";
  const targetIdentifier = code || (slug ? slug.trim() : "");

  return {
    title: `Join Mess — ${targetIdentifier || "MessKhata"}`,
    description: "View daily menu, meal slots, and request mess membership on MessKhata.",
  };
}

async function JoinMessDataLoader({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const code = sp?.code ? String(sp.code).trim().toUpperCase() : "";
  const targetIdentifier = code || (slug ? slug.trim() : "");

  let initialMess: any = null;
  let resolvedNotFound = false;

  if (targetIdentifier) {
    try {
      const admin = createAdminClient();
      const normalizedTarget = targetIdentifier.trim();
      const normalizedCode = normalizedTarget.toUpperCase();

      const { data: messData } = await admin
        .from("messes")
        .select("id, name, slug, join_code, address, area_landmark, diet_type, is_verified, is_published")
        .or(`slug.eq.${normalizedTarget},join_code.eq.${normalizedCode}`)
        .eq("is_published", true)
        .maybeSingle();

      if (messData) {
        const [plansRes, slotsRes, portionsRes] = await Promise.all([
          admin
            .from("plans")
            .select("id, type, name, price_paise")
            .eq("mess_id", messData.id)
            .eq("is_active", true),
          admin
            .from("meal_slots")
            .select("id, name, start_time, end_time")
            .eq("mess_id", messData.id)
            .eq("is_active", true)
            .order("start_time", { ascending: true }),
          admin
            .from("portion_types")
            .select("id, slot_id, name, price_paise, is_default, is_custom")
            .eq("mess_id", messData.id),
        ]);

        const dbPlans = plansRes.data || [];
        const dbSlots = slotsRes.data || [];
        const dbPortions: any[] = (portionsRes.data as any[]) || [];

        const plans = dbPlans.length > 0 ? dbPlans.map((p: any) => ({
          id: p.id,
          type: p.type,
          name: p.name,
          priceText: p.type === "monthly" ? `₹${p.price_paise / 100}/month` : "₹60 Half / ₹80 Full",
          desc: p.type === "monthly" ? "Full monthly meal coverage." : "₹0 debited when you skip before cutoff.",
          badge: p.type === "monthly" ? "Best Value" : "Most Popular",
        })) : [
          {
            id: "plan-ppm",
            type: "pay_per_meal",
            name: "Pay As You Eat (Per Meal)",
            priceText: "₹60 Half / ₹80 Full",
            desc: "₹0 debited when you skip before cutoff.",
            badge: "Most Popular",
          },
        ];

        const slots = dbSlots.length > 0
          ? dbSlots.map((s: any) => {
              const slotPortions = dbPortions.filter((p: any) => p.slot_id === s.id);
              const halfPortion = slotPortions.find((p: any) => !p.is_custom && p.name.toLowerCase().includes("half"));
              const fullPortion = slotPortions.find((p: any) => !p.is_custom && p.name.toLowerCase().includes("full"));
              return {
                id: s.id,
                name: s.name,
                timing: formatTimeRange12h(s.start_time, s.end_time) || "12:30 PM – 2:30 PM",
                halfPricePaise: halfPortion ? halfPortion.price_paise : 6000,
                fullPricePaise: fullPortion ? fullPortion.price_paise : 8000,
              };
            })
          : [
              {
                id: "slot-lunch",
                name: "Lunch",
                timing: "12:30 PM – 2:30 PM",
                halfPricePaise: 6000,
                fullPricePaise: 8000,
              },
              {
                id: "slot-dinner",
                name: "Dinner",
                timing: "7:30 PM – 9:30 PM",
                halfPricePaise: 6000,
                fullPricePaise: 8000,
              },
            ];

        initialMess = {
          id: messData.id,
          name: messData.name,
          slug: messData.slug,
          joinCode: messData.join_code,
          address: messData.address,
          isVerified: messData.is_verified === true,
          phone: "Shared upon approval",
          openDaysText: "Open all 7 days (Mon - Sun)",
          slots,
          plans,
        };
      } else {
        resolvedNotFound = true;
      }
    } catch (err) {
      console.warn("Server JoinMessPage lookup error:", err);
      resolvedNotFound = false;
      initialMess = null;
    }
  } else {
    resolvedNotFound = true;
  }

  return (
    <JoinMessClient
      initialMess={initialMess}
      targetIdentifier={targetIdentifier}
      initialNotFound={resolvedNotFound}
    />
  );
}

export default function JoinMessPage({ params, searchParams }: PageProps) {
  return (
    <Suspense fallback={<MessJoinSkeleton />}>
      <JoinMessDataLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
