import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { generateStudentQrDataUrl } from "@/lib/qrHelper";
import { getSafeAvatar } from "@/lib/avatar";
import { useStudentSystem } from "@/context/StudentContext";
import {
  getModalBackdropClass,
  getModalSurfaceClass,
  getModalCloseBtnClass,
  useModalEscape
} from "@/components/ui/modalTokens";
import {
  X,
  QrCode,
  ShieldCheck,
  Printer,
  Download,
  RotateCw,
  Cpu,
  GraduationCap,
  CheckCircle2
} from "lucide-react";

export const DigitalStudentIdModal = ({ student, isOpen, onClose }) => {
  const { isLight } = useStudentSystem();
  const [qrCodeUrl, setQrCodeUrl] = useState(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);

  useModalEscape(isOpen && !!student && !showVerifyModal, onClose);

  useEffect(() => {
    if (student && isOpen) {
      generateStudentQrDataUrl(student).then(setQrCodeUrl);
      setIsFlipped(false);
      setShowVerifyModal(false);
    }
  }, [student, isOpen]);

  if (!isOpen || !student) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (!qrCodeUrl) return;
    const link = document.createElement("a");
    link.href = qrCodeUrl;
    link.download = `AuraAcademy_ID_${student.id || "Scholar"}.png`;
    link.click();
  };

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Digital Scholar Credential"
        onClick={onClose}
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl ${getModalBackdropClass(
          isLight
        )}`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full max-w-lg border rounded-3xl p-6 sm:p-8 backdrop-blur-2xl overflow-hidden ${getModalSurfaceClass(
            isLight
          )}`}
        >
          {/* Subtle Ambient Radial Lighting */}
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Modal Header */}
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.08] mb-6 relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-academic-gold">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  Digital Scholar Credential
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                    Live Verified
                  </span>
                </h3>
                <p className="text-xs text-slate-400">Official encrypted cryptographic ID pass</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close digital ID modal"
              onClick={onClose}
              className={getModalCloseBtnClass(isLight)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Flip Container for Smart ID Card */}
          <div className="perspective-1000 mb-6 flex justify-center">
            <motion.div
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.6, type: "spring", stiffness: 200, damping: 25 }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative w-full max-w-[380px] h-[230px] sm:h-[240px] rounded-2xl cursor-pointer select-none"
              onClick={() => setIsFlipped(!isFlipped)}
            >
              {/* ================= FRONT OF CARD ================= */}
              <div
                style={{ backfaceVisibility: "hidden" }}
                className="absolute inset-0 rounded-2xl p-5 bg-gradient-to-br from-[#0e172e] via-[#090e1f] to-[#04060d] border border-academic-gold/40 shadow-xl flex flex-col justify-between overflow-hidden"
              >
                {/* Holographic Sheen Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent opacity-60 pointer-events-none transform -skew-x-12" />

                {/* Card Header */}
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                      <GraduationCap className="h-3.5 w-3.5 text-academic-gold" />
                    </div>
                    <div>
                      <span className="text-[11px] font-black tracking-wider text-white uppercase block leading-none">
                        AURA ACADEMY
                      </span>
                      <span className="text-[8px] font-mono text-amber-400/80 tracking-widest uppercase">
                        INSTITUTIONAL ID
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[9px] font-mono text-slate-400">
                    <Cpu className="h-3.5 w-3.5 text-amber-400" />
                    <span>NFC SMARTPASS</span>
                  </div>
                </div>

                {/* Card Body: Photo & Credentials */}
                <div className="flex items-center gap-3.5 my-auto">
                  <div className="relative flex-shrink-0">
                    <img
                      src={getSafeAvatar(student.avatar, student.name, "scholar")}
                      alt={student.name}
                      className="h-16 w-16 sm:h-18 sm:w-18 rounded-xl object-cover border-2 border-academic-gold/50 shadow-md"
                    />
                    <div className="absolute -bottom-1 -right-1 p-0.5 bg-emerald-500 rounded-full border border-black">
                      <ShieldCheck className="h-3 w-3 text-black" />
                    </div>
                  </div>

                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-sm font-extrabold text-white truncate">{student.name}</span>
                    <span className="text-[10px] font-mono font-bold text-amber-400 tracking-wider">
                      {student.id || "STU-2026-001"}
                    </span>
                    <span className="text-[10px] text-slate-300 truncate mt-0.5">
                      {student.department || "Computer Science"}
                    </span>
                    <div className="flex items-center gap-2 mt-1 text-[9px] text-slate-400">
                      <span>{student.year || "1st Year"}</span>
                      <span>•</span>
                      <span className="text-emerald-400">Status: Active</span>
                    </div>
                  </div>

                  {/* High-Resolution Dynamic Scannable QR Code */}
                  <div className="flex-shrink-0 bg-white p-1 rounded-xl shadow-md border border-white/20">
                    {qrCodeUrl ? (
                      <img src={qrCodeUrl} alt="Student QR Verification" className="h-14 w-14 object-contain" />
                    ) : (
                      <div className="h-14 w-14 flex items-center justify-center text-slate-400">
                        <QrCode className="h-6 w-6 animate-pulse" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Barcode & Flip Hint */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] text-[9px] font-mono text-slate-400">
                  <span>VALID THRU: 09/2027</span>
                  <span className="text-amber-400/80 flex items-center gap-1">
                    <RotateCw className="h-2.5 w-2.5" /> Click to flip
                  </span>
                </div>
              </div>

              {/* ================= BACK OF CARD ================= */}
              <div
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)"
                }}
                className="absolute inset-0 rounded-2xl p-5 bg-gradient-to-br from-[#0a1024] via-[#060a17] to-[#020308] border border-white/20 shadow-xl flex flex-col justify-between overflow-hidden text-left"
              >
                {/* Magnetic Stripe Graphic */}
                <div className="w-full h-8 bg-black/90 -mx-5 -mt-5 mb-2 border-b border-white/[0.08]" />

                <div className="space-y-1.5 text-[9px] text-slate-300">
                  <p className="font-semibold text-white">TERMS & CAMPUS PRIVILEGES:</p>
                  <p className="text-slate-400 text-[8px] leading-relaxed">
                    This credential card remains the property of Aura Academy. It grants physical and biometric access
                    to campus laboratories, libraries, and examination venues.
                  </p>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[8px] font-mono">
                    <div>REGISTRAR SIGNATURE: <span className="text-amber-400">Dr. Eleanor Vance</span></div>
                    <div>ENCRYPTED AUTH TOKEN: <span className="text-blue-400">AUTH-AURA-{student.id?.slice(-4) || "001"}</span></div>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-[8px] font-mono text-slate-400">
                  <span>LOST CARDS: security@aura-academy.edu</span>
                  <span className="text-amber-400 flex items-center gap-1">
                    <RotateCw className="h-2.5 w-2.5" /> Flip front
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Actions & Utilities */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              onClick={() => setShowVerifyModal(true)}
              className="py-2.5 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Verify QR</span>
            </button>
            <button
              onClick={handleDownload}
              className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
            <button
              onClick={handlePrint}
              className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Pass</span>
            </button>
          </div>

          {/* Interactive QR Live Verification Overlay */}
          {showVerifyModal && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-4 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-left"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Cryptographic Telemetry Verified
                </span>
                <button
                  onClick={() => setShowVerifyModal(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Close
                </button>
              </div>
              <div className="space-y-1 font-mono text-[10px] text-slate-300">
                <div>• Scholar ID: <span className="text-white">{student.id}</span></div>
                <div>• Scholar Name: <span className="text-white">{student.name}</span></div>
                <div>• Department: <span className="text-white">{student.department}</span></div>
                <div>• Enrollment Status: <span className="text-emerald-400 font-bold">VERIFIED ACTIVE</span></div>
                <div>• Tuition Clearance: <span className="text-white">{student.tuition_status || "Paid"}</span></div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
