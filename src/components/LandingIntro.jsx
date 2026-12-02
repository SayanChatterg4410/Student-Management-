import React, { useEffect } from "react";
import { TextFlippingBoard } from "@/components/ui/text-flipping-board";
import { playSound, preloadSound } from "@/components/sounds/react-bits-sound";
import reveal from "@/components/sounds/reveal";
import { motion, AnimatePresence } from "framer-motion";

const PORTAL_MESSAGE = "AURA ACADEMY\nSTUDENT PORTAL";

export const LandingIntro = ({ onEnter, isVisible, isLight = false }) => {
  useEffect(() => {
    if (!isVisible) return undefined;

    if (typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext)) {
      preloadSound(reveal);
      playSound(reveal, { volume: 4 }).catch(() => void 0);
    }

    // Total display duration: ~3.5 seconds
    // (Cascade finishes in ~1.2s, message holds pristine for ~2.3s, then smoothly flies out upwards)
    const timer = setTimeout(() => {
      onEnter();
    }, 3500);

    return () => clearTimeout(timer);
  }, [isVisible, onEnter]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="landing-intro"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.85, ease: [0.32, 0.72, 0, 1] },
          }}
          className={`fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-6 py-6 overflow-hidden select-none cursor-pointer transition-colors duration-300 ${
            isLight ? "bg-[#eef4fc]" : "cosmic-dark-surface bg-black"
          }`}
          onClick={onEnter}
        >
          {/* Subtle Ambient Radial Glow */}
          <div
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[600px] blur-[180px] rounded-full pointer-events-none ${
              isLight ? "bg-blue-400/[0.12]" : "bg-amber-500/[0.04]"
            }`}
          />

          {/* Mechanical Split-Flap Board with smooth upward fly-out */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              y: -500,
              opacity: 0,
              scale: 0.97,
              filter: "blur(12px)",
              transition: {
                duration: 0.85,
                ease: [0.32, 0.72, 0, 1], // Silky smooth upward glide
              },
            }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="w-full flex justify-center max-w-5xl relative z-10"
          >
            <TextFlippingBoard
              text={PORTAL_MESSAGE}
              rows={8}
              cols={22}
              isLight={isLight}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
