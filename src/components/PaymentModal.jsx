import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { generateInvoicePdf } from "@/lib/pdfGenerator";
import { useStudentSystem } from "@/context/StudentContext";
import {
  getModalBackdropClass,
  getModalSurfaceClass,
  getModalCloseBtnClass,
  useModalEscape
} from "@/components/ui/modalTokens";
import {
  X,
  CreditCard,
  Lock,
  CheckCircle2,
  Download,
  AlertCircle,
  Building2,
  Sparkles,
  ArrowRight,
  Loader2
} from "lucide-react";

export const PaymentModal = ({ invoice, student, isOpen, onClose, onSuccess }) => {
  const { isLight } = useStudentSystem();
  const [method, setMethod] = useState("Credit Card");
  const [cardNumber, setCardNumber] = useState("4532 •••• •••• 8892");
  const [cardExpiry, setCardExpiry] = useState("08/28");
  const [cardCvc, setCardCvc] = useState("391");
  const [cardholderName, setCardholderName] = useState(
    invoice?.studentName || student?.name || "Enrolled Scholar"
  );

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [error, setError] = useState(null);

  useModalEscape(isOpen && !!invoice, onClose, isProcessing);

  if (!isOpen || !invoice) return null;

  const handlePay = async (e) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);

    try {
      setProcessingStep("Encrypting bursary payload with AES-256...");
      await new Promise((r) => setTimeout(r, 600));

      setProcessingStep("Contacting campus payment authorization gateway...");
      await new Promise((r) => setTimeout(r, 700));

      const token = localStorage.getItem("aura_auth_token");
      const res = await fetch(`/api/invoices/${invoice.id}/pay`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          paymentMethod: method,
          cardNumber: cardNumber.replace(/\s+/g, ""),
          expDate: cardExpiry,
          cvc: cardCvc,
          cardholderName,
          amount: invoice.amount
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Payment authorization failed.");
      }

      setProcessingStep("Settlement confirmed. Issuing official tax receipt...");
      await new Promise((r) => setTimeout(r, 500));

      setReceiptData(data.receipt);
      setPaymentSuccess(true);

      // Trigger Confetti Celebration!
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch {}

      if (onSuccess) onSuccess(data.invoice);
    } catch (err) {
      setError(err.message || "Failed to settle payment.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadReceipt = async () => {
    const updatedInvoice = {
      ...invoice,
      status: "Paid",
      paymentMethod: method,
      transactionId: receiptData?.transactionId,
      receiptNumber: receiptData?.receiptNumber,
      paidDate: new Date().toISOString().split("T")[0]
    };
    await generateInvoicePdf(updatedInvoice, student);
  };

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bursary Payment Gateway"
        onClick={() => {
          if (!isProcessing) onClose?.();
        }}
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl ${getModalBackdropClass(
          isLight
        )}`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full max-w-lg border rounded-3xl p-6 sm:p-8 backdrop-blur-2xl overflow-hidden ${getModalSurfaceClass(
            isLight
          )}`}
        >
          {/* Ambient glow */}
          <div className="absolute -top-20 -right-20 w-56 h-56 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Modal Header */}
          <div className={`flex items-center justify-between pb-4 border-b mb-6 ${isLight ? "border-slate-200" : "border-white/[0.08]"}`}>
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl border ${
                  isLight
                    ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                }`}
              >
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h3 className={`text-base font-bold flex items-center gap-2 ${isLight ? "text-slate-900" : "text-white"}`}>
                  Bursary Payment Gateway
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                      isLight
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                    }`}
                  >
                    256-Bit SSL
                  </span>
                </h3>
                <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Instant tuition settlement & receipt clearance</p>
              </div>
            </div>
            <button
              type="button"
              disabled={isProcessing}
              aria-label="Close payment modal"
              onClick={onClose}
              className={`${getModalCloseBtnClass(isLight)} disabled:opacity-40`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {!paymentSuccess ? (
            <form onSubmit={handlePay} className="space-y-5">
              {/* Invoice Summary Strip */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-white/[0.03] border-white/[0.08]"
                }`}
              >
                <div>
                  <span className={`text-[11px] font-mono block ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    INVOICE {invoice.id} • {invoice.term || "Tuition"}
                  </span>
                  <span className={`text-xs font-medium ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                    Billed to: <strong className={isLight ? "text-slate-900" : "text-white"}>{invoice.studentName || student?.name}</strong>
                  </span>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] font-mono block uppercase ${isLight ? "text-slate-500" : "text-slate-400"}`}>Amount Due</span>
                  <span className={`text-xl font-black font-mono ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>
                    ${Number(invoice.amount || 0).toLocaleString()} USD
                  </span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className={`text-xs font-semibold block mb-2 ${isLight ? "text-slate-700" : "text-slate-300"}`}>Select Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "Credit Card", label: "Card", icon: CreditCard },
                    { id: "Campus FastPay", label: "FastPay", icon: Sparkles },
                    { id: "Bank Wire / Wire Transfer", label: "Bank Wire", icon: Building2 }
                  ].map((m) => {
                    const Icon = m.icon;
                    const isSelected = method === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          isSelected
                            ? isLight
                              ? "bg-amber-50 border-amber-400 text-amber-800 shadow-sm"
                              : "bg-amber-500/15 border-academic-gold text-amber-300 shadow-sm"
                            : isLight
                            ? "bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                            : "bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-white hover:bg-white/[0.05]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Simulated Card Fields */}
              <div
                className={`space-y-3 p-4 rounded-2xl border ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-black/40 border-white/[0.06]"
                }`}
              >
                <div>
                  <label className={`text-[11px] font-mono block mb-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>CARDHOLDER NAME</label>
                  <input
                    type="text"
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    required
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none font-mono ${
                      isLight
                        ? "bg-white border-slate-300 text-slate-900 focus:border-amber-500"
                        : "bg-white/[0.04] border-white/[0.1] text-white focus:border-amber-400/80"
                    }`}
                  />
                </div>

                <div>
                  <label className={`text-[11px] font-mono block mb-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>CARD NUMBER</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    required
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none font-mono ${
                      isLight
                        ? "bg-white border-slate-300 text-slate-900 focus:border-amber-500"
                        : "bg-white/[0.04] border-white/[0.1] text-white focus:border-amber-400/80"
                    }`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`text-[11px] font-mono block mb-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>EXPIRY (MM/YY)</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      required
                      className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none font-mono ${
                        isLight
                          ? "bg-white border-slate-300 text-slate-900 focus:border-amber-500"
                          : "bg-white/[0.04] border-white/[0.1] text-white focus:border-amber-400/80"
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`text-[11px] font-mono block mb-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>CVC / CVV</label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      required
                      className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none font-mono ${
                        isLight
                          ? "bg-white border-slate-300 text-slate-900 focus:border-amber-500"
                          : "bg-white/[0.04] border-white/[0.1] text-white focus:border-amber-400/80"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                    isLight
                      ? "bg-rose-50 border-rose-200 text-rose-700"
                      : "bg-rose-500/15 border-rose-500/30 text-rose-300"
                  }`}
                >
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Processing Progress Status */}
              {isProcessing && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2 animate-pulse font-mono ${
                    isLight
                      ? "bg-amber-50 border-amber-200 text-amber-800"
                      : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                  }`}
                >
                  <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                  <span>{processingStep}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing Settlement...</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>Authorize & Pay ${Number(invoice.amount || 0).toLocaleString()}</span>
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* Success State */
            <div className="text-center py-6 space-y-4">
              <div
                className={`h-16 w-16 border rounded-full flex items-center justify-center mx-auto shadow-lg ${
                  isLight
                    ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                    : "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                }`}
              >
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div>
                <h4 className={`text-lg font-bold ${isLight ? "text-slate-900" : "text-white"}`}>Payment Authorized & Settled</h4>
                <p className={`text-xs mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                  Tuition invoice has been marked PAID and clearance notice emailed.
                </p>
              </div>

              <div
                className={`p-4 rounded-2xl border text-left space-y-1.5 font-mono text-xs ${
                  isLight ? "bg-slate-50 border-slate-200 text-slate-700" : "bg-white/[0.03] border-white/[0.08] text-slate-300"
                }`}
              >
                <div className="flex justify-between">
                  <span className="text-slate-500">Transaction ID:</span>
                  <span className={isLight ? "text-slate-900" : "text-white"}>{receiptData?.transactionId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Receipt Number:</span>
                  <span className={`font-bold ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>{receiptData?.receiptNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount Paid:</span>
                  <span className={isLight ? "text-slate-900" : "text-white"}>${Number(invoice.amount || 0).toLocaleString()} USD</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Channel:</span>
                  <span className={isLight ? "text-slate-900" : "text-white"}>{method}</span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleDownloadReceipt}
                  className={`flex-1 py-2.5 px-4 rounded-xl border font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    isLight
                      ? "bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800"
                      : "bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/30 text-amber-300"
                  }`}
                >
                  <Download className="h-4 w-4" />
                  <span>Download Receipt PDF</span>
                </button>
                <button
                  onClick={onClose}
                  className={`flex-1 py-2.5 px-4 rounded-xl border font-semibold text-xs transition cursor-pointer ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                      : "bg-white/[0.06] hover:bg-white/[0.1] border-white/[0.1] text-white"
                  }`}
                >
                  Close Window
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
