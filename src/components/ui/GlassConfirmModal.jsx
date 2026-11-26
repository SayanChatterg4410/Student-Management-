import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, AlertCircle, Info, Trash2, X, Loader2 } from "lucide-react";
import {
  FOCUS_RING,
  getModalBackdropClass,
  getModalSurfaceClass,
  getModalCloseBtnClass,
  useModalEscape
} from "@/components/ui/modalTokens";

const TONE_STYLES = {
  danger: {
    iconBgDark: "bg-rose-500/15 border-rose-500/30 text-rose-400",
    iconBgLight: "bg-rose-50 border-rose-200 text-rose-600",
    badgeDark: "bg-rose-500/10 border-rose-500/25 text-rose-300",
    badgeLight: "bg-rose-50 border-rose-200 text-rose-700",
    confirmBtn: "bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_24px_rgba(225,29,72,0.35)]",
    topGlow: "from-rose-500/70 via-rose-400/40 to-transparent",
    Icon: Trash2
  },
  warning: {
    iconBgDark: "bg-amber-500/15 border-amber-500/30 text-amber-400",
    iconBgLight: "bg-amber-50 border-amber-200 text-amber-600",
    badgeDark: "bg-amber-500/10 border-amber-500/25 text-amber-300",
    badgeLight: "bg-amber-50 border-amber-200 text-amber-700",
    confirmBtn: "bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)]",
    topGlow: "from-amber-400/70 via-amber-300/40 to-transparent",
    Icon: AlertTriangle
  },
  info: {
    iconBgDark: "bg-blue-500/15 border-blue-500/30 text-blue-400",
    iconBgLight: "bg-blue-50 border-blue-200 text-blue-600",
    badgeDark: "bg-blue-500/10 border-blue-500/25 text-blue-300",
    badgeLight: "bg-blue-50 border-blue-200 text-blue-700",
    confirmBtn: "bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_24px_rgba(37,99,235,0.35)]",
    topGlow: "from-blue-500/70 via-sky-400/40 to-transparent",
    Icon: Info
  }
};

export const GlassConfirmModal = ({
  isOpen = false,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  detail = "",
  badge = "",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  isLoading = false,
  isLight = false,
  onConfirm,
  onCancel
}) => {
  const palette = TONE_STYLES[tone] || TONE_STYLES.danger;
  const ToneIcon = palette.Icon || AlertCircle;

  useModalEscape(isOpen, onCancel, isLoading);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="glass-confirm-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => {
            if (!isLoading) onCancel?.();
          }}
          className={`fixed inset-0 z-[110] flex items-center justify-center p-4 backdrop-blur-md ${getModalBackdropClass(
            isLight
          )}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="glass-confirm-title"
        >
          <motion.div
            key="glass-confirm-card"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-md rounded-3xl border overflow-hidden backdrop-blur-2xl ${getModalSurfaceClass(
              isLight
            )}`}
          >
            {/* Top Specular Edge */}
            <div className={`h-0.5 w-full bg-gradient-to-r ${palette.topGlow}`} />

            <div className="p-6 sm:p-7 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`p-3 rounded-2xl border flex-shrink-0 ${
                      isLight ? palette.iconBgLight : palette.iconBgDark
                    }`}
                  >
                    <ToneIcon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    {badge && (
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                          isLight ? palette.badgeLight : palette.badgeDark
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                    <h3
                      id="glass-confirm-title"
                      className={`text-base sm:text-lg font-semibold tracking-tight ${
                        isLight ? "text-slate-900" : "text-white"
                      }`}
                    >
                      {title}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => onCancel?.()}
                  aria-label="Close confirmation dialog"
                  className={`${getModalCloseBtnClass(isLight)} disabled:opacity-40`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Body Copy */}
              <div className="space-y-2 pl-0.5">
                <p
                  className={`text-sm leading-relaxed ${
                    isLight ? "text-slate-700" : "text-slate-200"
                  }`}
                >
                  {message}
                </p>
                {detail && (
                  <p
                    className={`text-xs font-mono leading-relaxed px-3 py-2 rounded-xl border ${
                      isLight
                        ? "bg-slate-900/[0.03] border-slate-900/[0.08] text-slate-600"
                        : "bg-white/[0.03] border-white/[0.07] text-slate-400"
                    }`}
                  >
                    {detail}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div
                className={`pt-4 border-t flex items-center justify-end gap-2.5 ${
                  isLight ? "border-slate-900/[0.08]" : "border-white/[0.08]"
                }`}
              >
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => onCancel?.()}
                  className={`px-4 py-2 rounded-full text-xs font-medium border transition cursor-pointer disabled:opacity-40 ${FOCUS_RING} ${
                    isLight
                      ? "bg-slate-100 hover:bg-slate-200 border-slate-300/70 text-slate-700"
                      : "bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.1] text-slate-300 hover:text-white"
                  }`}
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => onConfirm?.()}
                  className={`px-5 py-2 rounded-full text-xs font-semibold transition flex items-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed ${FOCUS_RING} ${palette.confirmBtn}`}
                >
                  {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{confirmLabel}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
