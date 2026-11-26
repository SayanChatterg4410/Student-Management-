import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const TOAST_STYLES = {
  dark: {
    error: "bg-rose-950/90 border-rose-500/35 text-rose-100 shadow-[0_18px_45px_rgba(0,0,0,0.8)]",
    success: "bg-emerald-950/90 border-emerald-500/35 text-emerald-100 shadow-[0_18px_45px_rgba(0,0,0,0.8)]",
    info: "bg-[#0b1326]/95 border-amber-400/35 text-slate-100 shadow-[0_18px_45px_rgba(0,0,0,0.8)]",
    icons: {
      error: "text-rose-400",
      success: "text-emerald-400",
      info: "text-amber-400"
    },
    dismiss: "hover:bg-white/10 text-slate-400 hover:text-white"
  },
  light: {
    error: "bg-white/95 border-rose-300/90 text-rose-950 shadow-[0_14px_36px_rgba(225,29,72,0.14)]",
    success: "bg-white/95 border-emerald-300/90 text-emerald-950 shadow-[0_14px_36px_rgba(5,150,105,0.14)]",
    info: "bg-white/95 border-amber-300/90 text-slate-900 shadow-[0_14px_36px_rgba(15,23,42,0.12)]",
    icons: {
      error: "text-rose-600",
      success: "text-emerald-600",
      info: "text-amber-600"
    },
    dismiss: "hover:bg-slate-900/[0.06] text-slate-500 hover:text-slate-900"
  }
};

export const ToastContainer = ({ toasts = [], onDismiss, isLight = false }) => {
  const theme = isLight ? TOAST_STYLES.light : TOAST_STYLES.dark;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const tone = toast.type === "error" || toast.type === "success" ? toast.type : "info";
          return (
            <motion.div
              key={toast.id}
              role="status"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              className={`pointer-events-auto p-4 rounded-2xl backdrop-blur-2xl border flex items-start gap-3 ${theme[tone]}`}
            >
              <div className="flex-shrink-0 mt-0.5">
                {tone === "error" && <AlertCircle className={`h-4 w-4 ${theme.icons.error}`} />}
                {tone === "success" && <CheckCircle2 className={`h-4 w-4 ${theme.icons.success}`} />}
                {tone === "info" && <Info className={`h-4 w-4 ${theme.icons.info}`} />}
              </div>

              <div className="flex-1 text-xs font-medium leading-relaxed">
                {toast.message}
              </div>

              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(toast.id)}
                className={`p-1 rounded-lg transition flex-shrink-0 cursor-pointer ${theme.dismiss}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
