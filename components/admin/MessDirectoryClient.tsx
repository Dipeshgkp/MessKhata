"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AdminMessItem,
  toggleMessVerifiedAction,
  toggleMessPublicDiscoveryAction,
  toggleMessPublishAction,
} from "@/app/actions/adminActions";
import {
  Search,
  ShieldCheck,
  Globe,
  Lock,
  ArrowRight,
  AlertTriangle,
  Store,
  Users,
  Check,
  X,
  Phone,
} from "lucide-react";

interface MessDirectoryClientProps {
  initialMesses: AdminMessItem[];
}

export function MessDirectoryClient({ initialMesses }: MessDirectoryClientProps) {
  const [messes, setMesses] = useState<AdminMessItem[]>(initialMesses);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "suspended" | "verified" | "public">("all");
  const [isPending, setIsPending] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Suspension modal state
  const [suspendModalMess, setSuspendModalMess] = useState<AdminMessItem | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  const showNotification = (message: string, type: "success" | "error" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleToggleVerified = async (messId: string, currentVal: boolean) => {
    setIsPending(true);
    const res = await toggleMessVerifiedAction({ messId, isVerified: !currentVal });
    setIsPending(false);

    if (res.success) {
      setMesses((prev) =>
        prev.map((m) => (m.id === messId ? { ...m, isVerified: !currentVal } : m))
      );
      showNotification(res.message);
    } else {
      showNotification(res.message, "error");
    }
  };

  const handleTogglePublic = async (messId: string, currentVal: boolean) => {
    setIsPending(true);
    const res = await toggleMessPublicDiscoveryAction({ messId, isPublic: !currentVal });
    setIsPending(false);

    if (res.success) {
      setMesses((prev) =>
        prev.map((m) => (m.id === messId ? { ...m, isPublic: !currentVal } : m))
      );
      showNotification(res.message);
    } else {
      showNotification(res.message, "error");
    }
  };

  const handleTogglePublish = async (mess: AdminMessItem) => {
    if (mess.isPublished) {
      // Open modal to input suspension reason
      setSuspendModalMess(mess);
      setSuspendReason("");
    } else {
      // Re-activate mess
      setIsPending(true);
      const res = await toggleMessPublishAction({ messId: mess.id, isPublished: true });
      setIsPending(false);
      if (res.success) {
        setMesses((prev) =>
          prev.map((m) => (m.id === mess.id ? { ...m, isPublished: true } : m))
        );
        showNotification(res.message);
      } else {
        showNotification(res.message, "error");
      }
    }
  };

  const confirmSuspension = async () => {
    if (!suspendModalMess) return;
    setIsPending(true);
    const res = await toggleMessPublishAction({
      messId: suspendModalMess.id,
      isPublished: false,
      reason: suspendReason.trim() || "Administrative review by Founder",
    });
    setIsPending(false);

    if (res.success) {
      setMesses((prev) =>
        prev.map((m) =>
          m.id === suspendModalMess.id ? { ...m, isPublished: false } : m
        )
      );
      showNotification(res.message);
      setSuspendModalMess(null);
    } else {
      showNotification(res.message, "error");
    }
  };

  const filteredMesses = messes.filter((m) => {
    // Filter pill check
    if (filter === "active" && !m.isPublished) return false;
    if (filter === "suspended" && m.isPublished) return false;
    if (filter === "verified" && !m.isVerified) return false;
    if (filter === "public" && !m.isPublic) return false;

    // Search query check
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.slug.toLowerCase().includes(q) ||
      m.joinCode.toLowerCase().includes(q) ||
      (m.phone && m.phone.toLowerCase().includes(q)) ||
      (m.ownerName && m.ownerName.toLowerCase().includes(q)) ||
      (m.areaLandmark && m.areaLandmark.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg border text-sm font-medium flex items-center gap-2 ${
            notification.type === "success"
              ? "bg-emerald-900 text-white border-emerald-800"
              : "bg-rose-900 text-white border-rose-800"
          }`}
        >
          {notification.type === "success" ? (
            <Check className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Search and Filters Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search mess by name, code, slug, phone, owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-emerald-700"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: "all", label: `All (${messes.length})` },
            { id: "active", label: "Active" },
            { id: "suspended", label: "Suspended" },
            { id: "verified", label: "Verified" },
            { id: "public", label: "Public" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? "bg-emerald-800 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* DESKTOP TABLE (hidden on small screens) */}
      <div className="hidden lg:block bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700 divide-y divide-slate-100">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Mess Details</th>
                <th className="px-4 py-3.5">Owner & Contact</th>
                <th className="px-4 py-3.5">Students</th>
                <th className="px-4 py-3.5">Verified</th>
                <th className="px-4 py-3.5">Discovery</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-normal">
              {filteredMesses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400 text-sm">
                    No messes match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredMesses.map((mess) => (
                  <tr key={mess.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/admin/messes/${mess.id}`}
                            className="font-bold text-slate-900 hover:text-emerald-800 hover:underline"
                          >
                            {mess.name}
                          </Link>
                          {mess.dietType === "veg_nonveg" ? (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 font-semibold border border-rose-200">
                              Veg+NonVeg
                            </span>
                          ) : (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                              Pure Veg
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                          <span className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold text-slate-700">
                            {mess.joinCode}
                          </span>
                          <span>/{mess.slug}</span>
                        </div>
                        {mess.areaLandmark && (
                          <p className="text-xs text-slate-500 line-clamp-1">
                            {mess.areaLandmark}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="text-xs space-y-0.5">
                        <div className="font-semibold text-slate-900">
                          {mess.ownerName || "Unnamed Owner"}
                        </div>
                        <div className="text-slate-500 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{mess.phone || mess.ownerPhone || "No Phone"}</span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{mess.approvedStudentsCount} active</span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <button
                        onClick={() => handleToggleVerified(mess.id, mess.isVerified)}
                        disabled={isPending}
                        className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold transition-colors ${
                          mess.isVerified
                            ? "bg-blue-100 text-blue-800 hover:bg-blue-200"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                        title="Click to toggle Verified Trust Badge"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{mess.isVerified ? "Verified" : "Unverified"}</span>
                      </button>
                    </td>

                    <td className="px-4 py-4">
                      <button
                        onClick={() => handleTogglePublic(mess.id, mess.isPublic)}
                        disabled={isPending}
                        className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold transition-colors ${
                          mess.isPublic
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        }`}
                        title="Click to toggle Public Mess Discovery"
                      >
                        {mess.isPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        <span>{mess.isPublic ? "Public" : "Invite-Only"}</span>
                      </button>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                          mess.isPublished
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {mess.isPublished ? "Active" : "Suspended"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleTogglePublish(mess)}
                          disabled={isPending}
                          className={`text-xs px-2.5 py-1 rounded font-medium transition-colors ${
                            mess.isPublished
                              ? "bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
                              : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
                          }`}
                        >
                          {mess.isPublished ? "Suspend" : "Activate"}
                        </button>
                        <Link
                          href={`/admin/messes/${mess.id}`}
                          className="p-1.5 text-slate-400 hover:text-slate-800 rounded hover:bg-slate-100"
                          title="Deep Dive"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MOBILE CARDS (visible on < 1024px) */}
      <div className="lg:hidden space-y-3">
        {filteredMesses.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 text-sm">
            No messes match your search or filter.
          </div>
        ) : (
          filteredMesses.map((mess) => (
            <div
              key={mess.id}
              className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/admin/messes/${mess.id}`}
                    className="font-bold text-base text-slate-900 hover:text-emerald-800"
                  >
                    {mess.name}
                  </Link>
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 font-mono">
                    <span className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold text-slate-700">
                      {mess.joinCode}
                    </span>
                    <span>/{mess.slug}</span>
                  </div>
                </div>

                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                    mess.isPublished
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  {mess.isPublished ? "Active" : "Suspended"}
                </span>
              </div>

              {/* Owner and active members */}
              <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-slate-100">
                <div>
                  <p className="text-slate-400 uppercase text-[10px] font-semibold">Owner</p>
                  <p className="font-semibold text-slate-800 truncate">
                    {mess.ownerName || "Unnamed"}
                  </p>
                  <p className="text-slate-500">{mess.phone || "No phone"}</p>
                </div>
                <div>
                  <p className="text-slate-400 uppercase text-[10px] font-semibold">Students</p>
                  <p className="font-semibold text-slate-800">
                    {mess.approvedStudentsCount} Active Enrolled
                  </p>
                  <p className="text-slate-500 capitalize">{mess.dietType?.replace("_", " ")}</p>
                </div>
              </div>

              {/* Action Buttons Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleToggleVerified(mess.id, mess.isVerified)}
                    disabled={isPending}
                    className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold ${
                      mess.isVerified
                        ? "bg-blue-100 text-blue-800"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{mess.isVerified ? "Verified" : "Unverified"}</span>
                  </button>

                  <button
                    onClick={() => handleTogglePublic(mess.id, mess.isPublic)}
                    disabled={isPending}
                    className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold ${
                      mess.isPublic
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {mess.isPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{mess.isPublic ? "Public" : "Invite"}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleTogglePublish(mess)}
                    disabled={isPending}
                    className={`text-xs px-3 py-1 rounded font-medium ${
                      mess.isPublished
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    }`}
                  >
                    {mess.isPublished ? "Suspend" : "Activate"}
                  </button>
                  <Link
                    href={`/admin/messes/${mess.id}`}
                    className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* SUSPENSION REASON MODAL */}
      {suspendModalMess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-bold text-base text-slate-900">Suspend Mess</h3>
              </div>
              <button
                onClick={() => setSuspendModalMess(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              Are you sure you want to suspend and unpublish{" "}
              <strong className="text-slate-900">{suspendModalMess.name}</strong>? Students will no
              longer be able to record meals or join this mess until re-activated.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Administrative Suspension Reason:
              </label>
              <textarea
                rows={3}
                placeholder="e.g., Unresolved hygiene grievance ticket #T-102 or owner request"
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                className="w-full text-sm p-2.5 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSuspendModalMess(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSuspension}
                disabled={isPending}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
              >
                {isPending ? "Suspending..." : "Confirm Suspension"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
