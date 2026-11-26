import { useEffect } from "react";

export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/70 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent";

export function getModalBackdropClass(isLight) {
  return isLight ? "bg-slate-900/35" : "bg-black/75";
}

export function getModalSurfaceClass(isLight) {
  return isLight
    ? "bg-white/95 border-slate-900/10 text-slate-900 shadow-[0_24px_60px_rgba(15,23,42,0.18)]"
    : "bg-[#070b19]/95 border-white/[0.12] text-white shadow-[0_24px_70px_rgba(0,0,0,0.85)]";
}

export function getModalCloseBtnClass(isLight) {
  return `p-2 rounded-xl transition cursor-pointer ${FOCUS_RING} ${
    isLight
      ? "text-slate-500 hover:text-slate-900 hover:bg-slate-900/[0.06]"
      : "text-slate-400 hover:text-white hover:bg-white/[0.08]"
  }`;
}

export function useModalEscape(isOpen, onClose, disabled = false) {
  useEffect(() => {
    if (!isOpen || disabled || typeof window === "undefined") return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, disabled, onClose]);
}
