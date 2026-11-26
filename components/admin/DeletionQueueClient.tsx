"use client";

import { useState } from "react";
import {
  AdminDeletionQueueItem,
  confirmPermanentDeletionAction,
} from "@/app/actions/adminActions";
import {
  UserX,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Store,
  User,
  X,
  Check,
  ShieldAlert,
} from "lucide-react";

interface DeletionQueueClientProps {
  initialQueue: AdminDeletionQueueItem[];
}

export function DeletionQueueClient({ initialQueue }: DeletionQueueClientProps) {
  const [queue, setQueue] = useState<AdminDeletionQueueItem[]>(initialQueue);
  const [selectedItem, setSelectedItem] = useState<AdminDeletionQueueItem | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showNotification = (message: string, type: "success" | "error" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleConfirmDeletion = async () => {
    if (!selectedItem) return;
    setIsProcessing(true);
    const res = await confirmPermanentDeletionAction({
      targetType: selectedItem.type,
      targetId: selectedItem.id,
    });
    setIsProcessing(false);

    if (res.success) {
      setQueue((prev) => prev.filter((item) => item.id !== selectedItem.id));
      showNotification(res.message);
      setSelectedItem(null);
    } else {
      showNotification(res.message, "error");
    }
  };

  const formatINR = (paise: number) => {
    return (paise / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });
  };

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

      {/* DPDP Compliance Notice Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 space-y-1">
          <p className="font-bold">Digital Personal Data Protection (DPDP) Act Compliance</p>
          <p>
            When a student requests erasure, personal identifiers (name, phone) are anonymized, and
            future meals are purged. Under Indian statutory retention laws, financial ledger records
            are preserved with redacted PII for accounting audits.
          </p>
        </div>
      </div>

      {/* Queue Items List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
        {queue.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400 space-y-1">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">Deletion Queue is Clear</p>
            <p className="text-xs">No pending DPDP erasure or mess archival requests.</p>
          </div>
        ) : (
          queue.map((item) => (
            <div
              key={item.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="space-y-1.5 max-w-xl">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      item.type === "profile"
                        ? "bg-purple-100 text-purple-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.type === "profile" ? (
                      <>
                        <User className="w-3 h-3" /> Student Erasure
                      </>
                    ) : (
                      <>
                        <Store className="w-3 h-3" /> Mess Archival
                      </>
                    )}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">{item.identifier}</span>
                </div>

                <h3 className="font-bold text-slate-900 text-base">{item.name}</h3>

                <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded border border-slate-100 font-mono">
                  {item.reason}
                </p>

                <p className="text-[11px] text-slate-400">
                  Requested on:{" "}
                  {new Date(item.requestedAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>

              {/* Balance Verification & Action Button */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 shrink-0">
                {item.hasUnsettledBalance ? (
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
                      <AlertTriangle className="w-3 h-3" /> Unsettled Dues:{" "}
                      {formatINR(item.outstandingDuesPaise)}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Settle balance before erasure
                    </p>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> ₹0 Dues Verified
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Process Erasure</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* TWO-STEP CONFIRMATION MODAL */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-bold text-base text-slate-900">
                  {selectedItem.type === "profile"
                    ? "Confirm DPDP Account Erasure"
                    : "Confirm Mess Archival"}
                </h3>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              Are you sure you want to permanently process this request for{" "}
              <strong className="text-slate-900">{selectedItem.name}</strong>?
            </p>

            {selectedItem.type === "profile" ? (
              <div className="p-3 bg-rose-50 rounded-lg border border-rose-100 text-xs text-rose-800 space-y-1">
                <p className="font-bold">Irreversible Action:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>Personal identifiers will be redacted to &quot;Redacted User&quot;.</li>
                  <li>Phone number will be sanitized.</li>
                  <li>All future scheduled meal bookings will be cancelled.</li>
                </ul>
              </div>
            ) : (
              <div className="p-3 bg-rose-50 rounded-lg border border-rose-100 text-xs text-rose-800 space-y-1">
                <p className="font-bold">Mess Archival:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>Mess will be unpublished and hidden from discovery.</li>
                  <li>Current join code will be permanently retired.</li>
                </ul>
              </div>
            )}

            {selectedItem.hasUnsettledBalance && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 font-medium flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Warning:</strong> This target has an unsettled balance or active members. Ensure offline
                  settlement has been completed before purging.
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletion}
                disabled={isProcessing}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors"
              >
                {isProcessing ? "Processing..." : "Yes, Permanently Purge"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
