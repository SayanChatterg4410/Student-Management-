import React, { useState } from "react";
import { useStudentSystem } from "@/context/StudentContext";
import { PaymentModal } from "@/components/PaymentModal";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import { CreditCard, CheckCircle2, Plus, Trash2, Download } from "lucide-react";

export const FinanceView = () => {
  const {
    invoices,
    toggleInvoiceStatus,
    deleteInvoice,
    downloadInvoicePdf,
    requestConfirm,
    paidTuitionPercent,
    openStudentModal,
    isAdmin,
    isStudent,
    currentScholar,
    students,
    isLight
  } = useStudentSystem();

  const [payingInvoice, setPayingInvoice] = useState(null);

  const scholar = currentScholar || null;

  // Student specific invoices matching on studentId or studentName
  const studentInvoices = invoices.filter(
    (inv) => {
      const invStudentId = inv.studentId || inv.student_id;
      const invStudentName = (inv.studentName || inv.student_name || "").toLowerCase();
      const matchId = scholar?.id && invStudentId === scholar.id;
      const matchName = scholar?.name && invStudentName === scholar.name.toLowerCase();
      return matchId || matchName;
    }
  );

  const displayInvoices = isStudent ? studentInvoices : invoices;

  // Telemetry metrics based on role
  const totalBilled = isStudent
    ? displayInvoices.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0)
    : invoices.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

  const totalCollected = isStudent
    ? displayInvoices
        .filter((inv) => inv.status === "Paid")
        .reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0)
    : invoices
        .filter((inv) => inv.status === "Paid")
        .reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

  const totalPending = totalBilled - totalCollected;

  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto">
      {/* Header Atmosphere & Action Strip */}
      <div className={`pt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b ${isLight ? "border-slate-900/[0.07]" : "border-white/[0.05]"}`}>
        <div className="space-y-2 max-w-2xl">
          <div className={`inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-400"}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
            <span>
              {isStudent
                ? "Personal Bursary Ledger • Student Financial Clearance"
                : "Bursary & Financial Ledger • Institutional Accounts"}
            </span>
          </div>
          <h1 className={`text-3xl sm:text-5xl font-semibold tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}>
            {isStudent ? "My Tuition & Bursary Clearances" : "Tuition & Bursary Ledgers"}
          </h1>
          <p className={`text-sm font-light leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
            {isStudent
              ? "View your personal semester tuition statements, Bursary department status, and settlement clearances."
              : "Automated tuition fee schedules, institutional disbursement receipts, and financial clearances."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full border ${isLight ? "bg-white/80 border-slate-200 shadow-sm" : "bg-black/30 border-white/[0.06]"}`}>
            <span className={`text-xs font-light ${isLight ? "text-slate-600" : "text-slate-400"}`}>
              {isStudent ? "Clearance Status:" : "Campus Settlement Ratio:"}
            </span>
            <span className={`text-xs font-mono font-bold ${isLight ? "text-teal-600" : "text-teal-300"}`}>
              {isStudent
                ? totalPending === 0
                  ? "Fully Settled ✓"
                  : `$${totalPending.toLocaleString()} Pending`
                : `${paidTuitionPercent}% Settled`}
            </span>
          </div>

          {/* Admin only: Issue Invoice */}
          {isAdmin && (
            <button
              onClick={() => openStudentModal("add_invoice")}
              className={`px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium tracking-wide shadow-[0_0_20px_rgba(37,99,235,0.4)] transition flex items-center gap-2 active:scale-95 cursor-pointer ${FOCUS_RING}`}
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Issue Invoice</span>
            </button>
          )}
        </div>
      </div>

      {/* Floating Telemetry Strip */}
      <div className={`py-7 px-6 sm:px-10 rounded-3xl border backdrop-blur-xl ${isLight ? "bg-white/70 border-slate-200 shadow-sm" : "bg-black/20 border-white/[0.06]"}`}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div className="space-y-1">
            <div className={`flex items-center gap-1.5 text-[11px] font-mono uppercase ${isLight ? "text-slate-500" : "text-slate-500"}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
              <span>{isStudent ? "My Term Tuition" : "Total Invoiced"}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                ${Math.round(totalBilled).toLocaleString()}
              </span>
            </div>
            <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              {isStudent ? "Current academic term fee" : "Current academic term"}
            </p>
          </div>

          <div className={`space-y-1 sm:border-l sm:pl-8 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
            <div className={`flex items-center gap-1.5 text-[11px] font-mono uppercase ${isLight ? "text-slate-500" : "text-slate-500"}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Cleared & Settled</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight font-mono ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>
                ${Math.round(totalCollected).toLocaleString()}
              </span>
            </div>
            <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              {isStudent ? "Bursary clearance granted" : "Bursary depository confirmed"}
            </p>
          </div>

          <div className={`space-y-1 border-t sm:border-t-0 sm:border-l sm:pl-8 pt-5 sm:pt-0 ${isLight ? "border-slate-200" : "border-white/[0.06]"}`}>
            <div className={`flex items-center gap-1.5 text-[11px] font-mono uppercase ${isLight ? "text-slate-500" : "text-slate-500"}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span>{isStudent ? "Balance Outstanding" : "Pending Collections"}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight font-mono ${
                  totalPending === 0
                    ? isLight ? "text-slate-400" : "text-slate-400"
                    : isLight ? "text-amber-600" : "text-amber-300"
                }`}
              >
                ${Math.round(totalPending).toLocaleString()}
              </span>
            </div>
            <p className={`text-xs font-light ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              {isStudent
                ? totalPending === 0
                  ? "All accounts in good standing"
                  : "Due prior to final exams"
                : "Due prior to semester finals"}
            </p>
          </div>
        </div>
      </div>

      {/* Invoices Ledger Table */}
      <div className={`rounded-3xl border backdrop-blur-xl overflow-hidden ${isLight ? "bg-white/70 border-slate-200 shadow-sm" : "bg-black/25 border-white/[0.06]"}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className={`text-[11px] uppercase tracking-wider font-mono border-b ${isLight ? "text-slate-500 border-slate-200 bg-slate-50/80" : "text-slate-500 border-white/[0.06]"}`}>
              <tr>
                <th className="px-6 py-4 font-normal">Invoice Reference</th>
                {!isStudent && <th className="px-6 py-4 font-normal">Scholar Details</th>}
                <th className="px-6 py-4 font-normal">Term / Description</th>
                <th className="px-6 py-4 font-normal">Bill Amount</th>
                <th className="px-6 py-4 font-normal">Due Date</th>
                <th className="px-6 py-4 font-normal text-center">Settlement Status</th>
                <th className="px-6 py-4 font-normal text-right">
                  {isAdmin ? "Ledger Actions" : isStudent ? "Action / Clearance" : "Authorization"}
                </th>
              </tr>
            </thead>
            <tbody className={`divide-y font-sans ${isLight ? "divide-slate-100" : "divide-white/[0.04]"}`}>
              {displayInvoices.length === 0 ? (
                <tr>
                  <td colSpan={isStudent ? 6 : 7} className="px-6 py-16 text-center">
                    <CreditCard className={`h-10 w-10 mx-auto mb-2 ${isLight ? "text-slate-300" : "text-slate-600"}`} />
                    <p className={`text-sm ${isLight ? "text-slate-600" : "text-slate-300"}`}>No Billing Invoices Generated</p>
                    <p className={`text-xs mt-1 ${isLight ? "text-slate-400" : "text-slate-500"}`}>
                      {isStudent
                        ? "You have no outstanding tuition fees or billing notices."
                        : "No tuition fees or institutional bursary ledger entries recorded yet."}
                    </p>
                  </td>
                </tr>
              ) : (
                displayInvoices.map((inv) => (
                  <tr key={inv.id} className={`transition ${isLight ? "hover:bg-slate-50/80" : "hover:bg-white/[0.02]"}`}>
                    <td className="px-6 py-4 font-mono text-xs text-blue-500">
                      {inv.id}
                    </td>
                    {!isStudent && (
                      <td className="px-6 py-4">
                        <div className={`font-medium text-xs ${isLight ? "text-slate-900" : "text-white"}`}>{inv.studentName || inv.student_name}</div>
                        <div className={`text-[10px] font-mono ${isLight ? "text-slate-500" : "text-slate-500"}`}>{inv.studentId || inv.student_id}</div>
                      </td>
                    )}
                    <td className={`px-6 py-4 text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                      {inv.description || inv.term || "Tuition Fee"}
                    </td>
                    <td className={`px-6 py-4 font-mono font-medium text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
                      ${Number(inv.amount).toLocaleString()}
                    </td>
                    <td className={`px-6 py-4 text-xs font-mono ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                      {inv.dueDate || inv.due_date || inv.date || inv.issueDate || inv.issue_date || "N/A"}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span
                        className={`inline-block px-3 py-0.5 rounded-full text-xs font-mono border ${
                          inv.status === "Paid"
                            ? isLight
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : inv.status === "Overdue"
                            ? isLight
                              ? "bg-rose-50 text-rose-700 border-rose-300"
                              : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            : isLight
                            ? "bg-amber-50 text-amber-700 border-amber-300"
                            : "bg-amber-500/10 text-amber-300 border-amber-500/20"
                        }`}
                      >
                        {inv.status === "Paid" ? "Settled" : inv.status === "Overdue" ? "Overdue" : "Pending"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Download Official Receipt PDF */}
                        <button
                          onClick={() => downloadInvoicePdf(inv)}
                          className={`p-1.5 rounded-full transition cursor-pointer ${FOCUS_RING} ${isLight ? "text-slate-500 hover:text-amber-600 hover:bg-amber-50" : "text-slate-400 hover:text-amber-400 hover:bg-white/[0.06]"}`}
                          title="Download Official PDF Receipt"
                          aria-label={`Download receipt for invoice ${inv.id}`}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>

                        {isAdmin ? (
                          <>
                            {inv.status !== "Paid" && (
                              <button
                                onClick={() => setPayingInvoice(inv)}
                                className={`px-3 py-1 rounded-full text-[11px] font-mono bg-emerald-500 hover:bg-emerald-400 text-black font-semibold shadow-sm transition cursor-pointer ${FOCUS_RING}`}
                              >
                                Settle
                              </button>
                            )}
                            <button
                              onClick={() => toggleInvoiceStatus(inv.id)}
                              className={`px-3 py-1 rounded-full text-[11px] font-mono transition cursor-pointer ${FOCUS_RING} ${
                                inv.status === "Paid"
                                  ? isLight
                                    ? "bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200"
                                    : "bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 border border-white/[0.06]"
                                  : isLight
                                  ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                                  : "bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 border border-white/[0.1]"
                              }`}
                            >
                              {inv.status === "Paid" ? "Mark Pending" : "Mark Paid"}
                            </button>
                            <button
                              onClick={() => {
                                requestConfirm({
                                  title: "Delete Bursary Invoice",
                                  badge: "Bursary Ledger",
                                  message: `Delete invoice ${inv.id}?`,
                                  detail: `${inv.studentName || inv.student_name || "Scholar"} • $${Number(inv.amount || 0).toLocaleString()} (${inv.status || "Pending"})`,
                                  confirmLabel: "Delete Invoice",
                                  tone: "danger",
                                  onConfirm: () => deleteInvoice(inv.id)
                                });
                              }}
                              className={`p-1.5 rounded-full transition cursor-pointer ${FOCUS_RING} ${isLight ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50" : "text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"}`}
                              title="Delete Invoice"
                              aria-label={`Delete invoice ${inv.id}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : isStudent ? (
                          <>
                            {inv.status === "Paid" ? (
                              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-mono border ${isLight ? "bg-emerald-50 text-emerald-700 border-emerald-300" : "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"}`}>
                                <CheckCircle2 className="h-3 w-3" />
                                Settled
                              </span>
                            ) : (
                              <button
                                onClick={() => setPayingInvoice(inv)}
                                className={`px-3.5 py-1 rounded-full text-[11px] font-mono bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-medium shadow-[0_0_12px_rgba(16,185,129,0.4)] transition cursor-pointer ${FOCUS_RING}`}
                              >
                                Pay Online
                              </button>
                            )}
                          </>
                        ) : (
                          <span className={`text-[11px] font-mono ${isLight ? "text-slate-400" : "text-slate-500"}`}>
                            Bursar Controlled
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bursary Payment Gateway Modal */}
      {payingInvoice && (
        <PaymentModal
          invoice={payingInvoice}
          student={scholar || students.find((s) => s.id === payingInvoice?.student_id || s.id === payingInvoice?.studentId)}
          isOpen={!!payingInvoice}
          onClose={() => setPayingInvoice(null)}
          onSuccess={() => setPayingInvoice(null)}
        />
      )}
    </div>
  );
};
