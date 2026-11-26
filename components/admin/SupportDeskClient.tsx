"use client";

import { useState } from "react";
import {
  AdminSupportTicketItem,
  updateSupportTicketAction,
} from "@/app/actions/adminActions";
import {
  Search,
  LifeBuoy,
  CheckCircle2,
  Clock,
  AlertCircle,
  Mail,
  Phone,
  MessageSquare,
  X,
  ExternalLink,
  Save,
  Check,
  AlertTriangle,
} from "lucide-react";

interface SupportDeskClientProps {
  initialTickets: AdminSupportTicketItem[];
}

export function SupportDeskClient({ initialTickets }: SupportDeskClientProps) {
  const [tickets, setTickets] = useState<AdminSupportTicketItem[]>(initialTickets);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "in_progress" | "resolved">("all");
  const [selectedTicket, setSelectedTicket] = useState<AdminSupportTicketItem | null>(null);

  // Edit ticket state
  const [ticketStatus, setTicketStatus] = useState<"open" | "in_progress" | "resolved">("open");
  const [adminNotes, setAdminNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showNotification = (message: string, type: "success" | "error" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleOpenTicket = (ticket: AdminSupportTicketItem) => {
    setSelectedTicket(ticket);
    setTicketStatus(ticket.status);
    setAdminNotes(ticket.adminNotes || "");
  };

  const handleSaveTicket = async () => {
    if (!selectedTicket) return;
    setIsSaving(true);
    const res = await updateSupportTicketAction({
      ticketId: selectedTicket.id,
      status: ticketStatus,
      adminNotes: adminNotes.trim(),
    });
    setIsSaving(false);

    if (res.success) {
      const updated: AdminSupportTicketItem = {
        ...selectedTicket,
        status: ticketStatus,
        adminNotes: adminNotes.trim(),
        resolvedAt: ticketStatus === "resolved" ? new Date().toISOString() : undefined,
      };
      setSelectedTicket(updated);
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showNotification(res.message);
    } else {
      showNotification(res.message, "error");
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.ticketCode.toLowerCase().includes(q) ||
      t.fullName.toLowerCase().includes(q) ||
      t.contactEmail.toLowerCase().includes(q) ||
      (t.phone && t.phone.toLowerCase().includes(q)) ||
      (t.messCode && t.messCode.toLowerCase().includes(q)) ||
      t.subject.toLowerCase().includes(q) ||
      t.message.toLowerCase().includes(q)
    );
  });

  const sanitizePhone = (rawPhone?: string) => {
    if (!rawPhone) return "";
    const digits = rawPhone.replace(/\D/g, "");
    if (digits.length === 10) return `91${digits}`;
    return digits;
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

      {/* Toolbar: Search & Filter Tabs */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tickets by code, name, email, phone, subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: "all", label: `All (${tickets.length})` },
            { id: "open", label: `Open (${tickets.filter((t) => t.status === "open").length})` },
            { id: "in_progress", label: "In Progress" },
            { id: "resolved", label: "Resolved" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === tab.id
                  ? "bg-emerald-800 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
        {filteredTickets.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400 space-y-1">
            <LifeBuoy className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-600">No support tickets found</p>
            <p className="text-xs">There are no inquiries or grievances matching this criteria.</p>
          </div>
        ) : (
          filteredTickets.map((ticket) => (
            <div
              key={ticket.id}
              onClick={() => handleOpenTicket(ticket)}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 cursor-pointer transition-colors"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">
                    #{ticket.ticketCode}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {ticket.category || "General"}
                  </span>
                  {ticket.messCode && (
                    <span className="text-xs text-slate-500 font-mono">
                      Mess: {ticket.messCode}
                    </span>
                  )}
                  {ticket.role && (
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      • {ticket.role}
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{ticket.subject}</h3>
                <p className="text-xs text-slate-500 line-clamp-2">{ticket.message}</p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-1">
                  <span className="font-medium text-slate-700">{ticket.fullName}</span>
                  <span>•</span>
                  <span>{ticket.contactEmail}</span>
                  {ticket.phone && (
                    <>
                      <span>•</span>
                      <span>{ticket.phone}</span>
                    </>
                  )}
                  <span>•</span>
                  <span>
                    {new Date(ticket.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                <span
                  className={`text-xs px-3 py-1 rounded-full font-bold capitalize ${
                    ticket.status === "open"
                      ? "bg-amber-100 text-amber-800"
                      : ticket.status === "in_progress"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {ticket.status === "in_progress" ? "In Progress" : ticket.status}
                </span>

                {ticket.adminNotes && (
                  <span className="text-[11px] text-slate-500 italic flex items-center gap-1">
                    <MessageSquare className="w-3 h-3 text-slate-400" /> Notes saved
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* DETAIL MODAL / DRAWER */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-5">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                    #{selectedTicket.ticketCode}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {selectedTicket.category || "General"}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{selectedTicket.subject}</h2>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Submitter & Metadata Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
              <div>
                <p className="text-slate-400 font-semibold uppercase text-[10px]">Submitted By</p>
                <p className="font-bold text-slate-900 mt-0.5 text-sm">{selectedTicket.fullName}</p>
                <p className="text-slate-600 mt-0.5">{selectedTicket.contactEmail}</p>
                {selectedTicket.phone && (
                  <p className="text-slate-600 mt-0.5">{selectedTicket.phone}</p>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-slate-400 font-semibold uppercase text-[10px]">Context</p>
                <p className="text-slate-700">
                  Role: <span className="font-semibold capitalize">{selectedTicket.role || "User"}</span>
                </p>
                {selectedTicket.messCode && (
                  <p className="text-slate-700">
                    Mess Code: <span className="font-mono font-bold">{selectedTicket.messCode}</span>
                  </p>
                )}
                <p className="text-slate-500">
                  Received:{" "}
                  {new Date(selectedTicket.createdAt).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
            </div>

            {/* Ticket Message Body */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Grievance / Message Body
              </label>
              <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {selectedTicket.message}
              </div>
            </div>

            {/* Quick Contact Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={`mailto:${selectedTicket.contactEmail}?subject=Re: [MessKhata Support #${selectedTicket.ticketCode}] ${encodeURIComponent(
                  selectedTicket.subject
                )}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 shadow-sm transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-emerald-800" />
                <span>Reply via Email</span>
              </a>

              {selectedTicket.phone && (
                <a
                  href={`https://wa.me/${sanitizePhone(selectedTicket.phone)}?text=Hello%20${encodeURIComponent(
                    selectedTicket.fullName
                  )},%20reaching%20out%20from%20MessKhata%20regarding%20support%20ticket%20%23${selectedTicket.ticketCode}.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Submitter</span>
                </a>
              )}
            </div>

            {/* Founder Actions: Status Selector & Admin Notes */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Ticket Resolution Status
                </label>
                <div className="flex items-center gap-2">
                  {[
                    { id: "open", label: "Open", color: "amber" },
                    { id: "in_progress", label: "In Progress", color: "blue" },
                    { id: "resolved", label: "Resolved", color: "emerald" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setTicketStatus(s.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        ticketStatus === s.id
                          ? s.color === "amber"
                            ? "bg-amber-100 text-amber-800 border-2 border-amber-400"
                            : s.color === "blue"
                            ? "bg-blue-100 text-blue-800 border-2 border-blue-400"
                            : "bg-emerald-100 text-emerald-800 border-2 border-emerald-500"
                          : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Internal Founder Admin Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="Record internal resolution notes, phone call summaries, refund details, or investigation steps..."
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="w-full text-sm p-3 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleSaveTicket}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg shadow-sm transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? "Saving..." : "Save Updates"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
