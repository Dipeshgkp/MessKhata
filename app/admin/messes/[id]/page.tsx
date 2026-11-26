"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  AdminMessDeepDive,
  getAdminMessDeepDiveAction,
} from "@/app/actions/adminActions";
import {
  ArrowLeft,
  ShieldCheck,
  Globe,
  Lock,
  Users,
  Utensils,
  IndianRupee,
  Calendar,
  ExternalLink,
  Phone,
  MapPin,
  AlertTriangle,
} from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function AdminMessDeepDivePage({ params }: PageProps) {
  const resolvedParams = use(params);
  const [data, setData] = useState<AdminMessDeepDive | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let isMounted = true;
    getAdminMessDeepDiveAction(resolvedParams.id).then((res) => {
      if (isMounted) {
        if (res.success && res.data) {
          setData(res.data);
        } else {
          setErrorMsg(res.message || "Failed to load mess details.");
        }
        setIsLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [resolvedParams.id]);

  const formatINR = (paise: number) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-slate-200/60 rounded-lg w-32 animate-pulse" />
        <div className="h-44 bg-white rounded-xl border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="p-12 text-center bg-white rounded-xl border border-slate-200 space-y-3">
        <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
        <p className="font-bold text-slate-800">{errorMsg || "Mess Not Found"}</p>
        <Link
          href="/admin/messes"
          className="inline-block text-xs font-semibold text-emerald-800 hover:underline"
        >
          ← Return to Mess Directory
        </Link>
      </div>
    );
  }

  const { mess, portions, membersCount, recentMembers, recentHolidays, ledgerStats } = data;

  return (
    <div className="space-y-6">
      {/* Breadcrumb / Back button */}
      <div className="flex items-center gap-2">
        <Link
          href="/admin/messes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Messes</span>
        </Link>
      </div>

      {/* Main Mess Card Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{mess.name}</h1>
              {mess.is_verified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Mess
                </span>
              )}
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                  mess.is_published
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {mess.is_published ? "Active" : "Suspended"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono">
              <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-800 font-bold">
                CODE: {mess.join_code}
              </span>
              <span>•</span>
              <span>slug: {mess.slug}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                {mess.is_public ? (
                  <span className="text-emerald-700 flex items-center gap-0.5">
                    <Globe className="w-3.5 h-3.5" /> Public Discovery On
                  </span>
                ) : (
                  <span className="text-slate-400 flex items-center gap-0.5">
                    <Lock className="w-3.5 h-3.5" /> Invite-Only
                  </span>
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/join/${mess.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Public Join Page</span>
            </Link>
          </div>
        </div>

        {/* Location & Metadata Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-700">Address & Landmark</p>
              <p className="text-slate-500 mt-0.5">{mess.address || "No street address"}</p>
              {mess.area_landmark && (
                <p className="text-emerald-700 font-medium mt-0.5">{mess.area_landmark}</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-700">Direct Contact</p>
              <p className="text-slate-600 mt-0.5">{mess.phone || "No phone registered"}</p>
              <p className="text-slate-400 capitalize mt-0.5">
                Diet: {mess.diet_type?.replace("_", " ") || "Pure Veg"}
              </p>
            </div>
          </div>

          <div>
            <p className="font-semibold text-slate-700">Platform Onboarding</p>
            <p className="text-slate-500 mt-0.5">
              Registered on {new Date(mess.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
            {mess.notes && (
              <p className="text-rose-600 font-medium mt-1 text-[11px]">Note: {mess.notes}</p>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Approved Students</span>
            <Users className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{membersCount.approved}</div>
          <p className="text-[11px] text-slate-400">{membersCount.pending} pending approvals</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Active Portions</span>
            <Utensils className="w-4 h-4 text-blue-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{portions.length}</div>
          <p className="text-[11px] text-slate-400">Meal pricing tiers configured</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Mess Khata Charges</span>
            <IndianRupee className="w-4 h-4 text-purple-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatINR(ledgerStats.totalCharges)}
          </div>
          <p className="text-[11px] text-slate-400">
            {ledgerStats.count} ledger events recorded
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Payments Settled</span>
            <IndianRupee className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatINR(ledgerStats.totalPayments)}
          </div>
          <p className="text-[11px] text-slate-400">Verified student dues paid</p>
        </div>
      </div>

      {/* Two Column Section: Portions & Members */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Meal Portions & Pricing</h2>
            <span className="text-xs text-slate-400">{portions.length} Tiers</span>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {portions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No portion tiers configured for this mess.
              </div>
            ) : (
              portions.map((p: any) => (
                <div key={p.id} className="p-4 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-800 text-sm">{p.name}</span>
                    <div className="flex items-center gap-2 mt-0.5 text-slate-500">
                      <span>Slot: {p.meal_slots?.name || "All Day"}</span>
                      {p.is_default && (
                        <span className="text-[10px] px-1.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                          Default
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="font-mono font-bold text-sm text-slate-900">
                    {formatINR(p.price_paise)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Recent Student Members</h2>
            <span className="text-xs text-slate-400">
              {recentMembers.length} of {membersCount.approved + membersCount.pending}
            </span>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {recentMembers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No students enrolled in this mess yet.
              </div>
            ) : (
              recentMembers.map((m: any) => (
                <div key={m.id} className="p-4 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-900 text-sm">
                      {m.profiles?.full_name || "Enrolled Student"}
                    </p>
                    <p className="text-slate-500">
                      {m.profiles?.phone || "No phone"} • Joined{" "}
                      {new Date(m.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold capitalize ${
                      m.status === "approved"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : m.status === "pending"
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Holidays List */}
      {recentHolidays && recentHolidays.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-800" />
            <h3 className="font-bold text-sm text-slate-900">Declared Mess Holidays</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {recentHolidays.map((h: any) => (
              <div
                key={h.id}
                className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs space-y-0.5"
              >
                <div className="font-semibold text-slate-800">{h.name || "Holiday"}</div>
                <div className="text-slate-500 font-mono">{h.date}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
