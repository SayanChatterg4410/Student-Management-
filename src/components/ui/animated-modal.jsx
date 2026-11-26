import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import React, { createContext, useContext, useEffect, useRef } from "react";
import { X as XIcon } from "lucide-react";
import {
  getModalBackdropClass,
  getModalSurfaceClass,
  getModalCloseBtnClass,
  useModalEscape
} from "@/components/ui/modalTokens";

const ModalContext = createContext(undefined);

export const ModalProvider = ({ children, open, setOpen }) => {
  return (
    <ModalContext.Provider value={{ open, setOpen }}>
      {children}
    </ModalContext.Provider>
  );
};

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return context;
};

export function Modal({ children, open, setOpen }) {
  return <ModalProvider open={open} setOpen={setOpen}>{children}</ModalProvider>;
}

export const ModalTrigger = ({ children, className, onClick }) => {
  const { setOpen } = useModal();
  return (
    <button
      className={cn(
        "px-4 py-2 rounded-xl text-white text-center relative overflow-hidden",
        className
      )}
      onClick={(e) => {
        onClick && onClick(e);
        setOpen(true);
      }}
    >
      {children}
    </button>
  );
};

export const ModalBody = ({ children, className }) => {
  const { open, setOpen } = useModal();
  const isLight =
    typeof document !== "undefined" && document.documentElement.classList.contains("light");

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
  }, [open]);

  useModalEscape(open, () => setOpen(false));

  const modalRef = useRef(null);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, backdropFilter: "blur(12px)" }}
          exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
          className={`fixed inset-0 h-full w-full flex items-center justify-center z-50 p-4 sm:p-6 ${getModalBackdropClass(
            isLight
          )}`}
          onClick={() => setOpen(false)}
        >
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
            }}
            className={cn(
              `w-full max-w-2xl max-h-[90vh] overflow-y-auto border rounded-3xl p-6 sm:p-8 relative z-50 backdrop-blur-2xl custom-scrollbar ${getModalSurfaceClass(
                isLight
              )}`,
              className
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top hairline specular highlight */}
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setOpen(false)}
              className={`absolute top-5 right-5 rounded-full ${getModalCloseBtnClass(isLight)}`}
            >
              <XIcon className="h-4 w-4" />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const ModalContent = ({ children, className }) => {
  return <div className={cn("flex flex-col flex-1", className)}>{children}</div>;
};

export const ModalFooter = ({ children, className }) => {
  return (
    <div
      className={cn(
        "flex justify-end gap-3 pt-6 mt-6 border-t border-white/10",
        className
      )}
    >
      {children}
    </div>
  );
};
