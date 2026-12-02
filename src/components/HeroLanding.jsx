import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Sun, Moon } from "lucide-react";
import { useStudentSystem } from "@/context/StudentContext";
import { CanvasText } from "@/components/ui/canvas-text";
import { FOCUS_RING } from "@/components/ui/modalTokens";

const FLIP_PHRASES = ["Lightning Speed", "your fingertips"];
const FLIP_COLORS = [
  "rgba(0, 153, 255, 1)",
  "rgba(0, 153, 255, 0.9)",
  "rgba(0, 153, 255, 0.8)",
  "rgba(0, 153, 255, 0.7)",
  "rgba(0, 153, 255, 0.6)",
  "rgba(0, 153, 255, 0.5)",
  "rgba(0, 153, 255, 0.4)",
  "rgba(0, 153, 255, 0.3)",
  "rgba(0, 153, 255, 0.2)",
  "rgba(0, 153, 255, 0.1)",
];

const LIGHT_FLIP_COLORS = [
  "rgba(37, 99, 235, 1)",
  "rgba(37, 99, 235, 0.9)",
  "rgba(2, 132, 199, 0.85)",
  "rgba(37, 99, 235, 0.75)",
  "rgba(59, 130, 246, 0.65)",
  "rgba(37, 99, 235, 0.55)",
  "rgba(59, 130, 246, 0.45)",
  "rgba(37, 99, 235, 0.35)",
  "rgba(59, 130, 246, 0.25)",
  "rgba(37, 99, 235, 0.15)",
];

export const HeroLanding = ({ onEnterPortal, onExploreStudents }) => {
  const { setActiveView, currentUser, isLight, toggleTheme } = useStudentSystem();
  const [phraseIndex, setPhraseIndex] = useState(0);

  // Alternate smoothly every 3 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % FLIP_PHRASES.length);
    }, 3000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className={`relative flex min-h-screen w-full flex-col justify-between p-0 overflow-hidden select-none transition-colors duration-300 ${
        isLight ? "bg-[#eef4fc]" : "bg-black"
      }`}
    >
      {/* 100% Full-Screen Edge-to-Edge Cosmic Artwork Background */}
      <div className="pointer-events-none absolute inset-0 w-full h-full overflow-hidden z-0">
        <picture>
          <source srcSet="/hero-bg.avif" type="image/avif" />
          <source srcSet="/hero-bg.webp" type="image/webp" />
          <img
            src="/hero-bg.jpg"
            alt="Space flight background"
            decoding="async"
            fetchpriority="high"
            className={`h-full w-full object-cover object-[center_32%] scale-100 transition-all duration-500 ${
              isLight ? "opacity-45 brightness-115 contrast-90 saturate-95" : ""
            }`}
          />
        </picture>

        {isLight ? (
          <>
            {/* Airy daylight frosted veil keeping typography crisp while preserving the rocket illustration on the right */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#eef4fc]/95 via-[#f4f8ff]/82 to-[#eef4fc]/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#eef4fc]/85 via-transparent to-white/55" />
            <div className="absolute -top-24 -left-24 w-[540px] h-[540px] rounded-full bg-sky-300/25 blur-[140px]" />
            <div className="absolute bottom-0 left-1/4 w-[480px] h-[480px] rounded-full bg-amber-200/25 blur-[140px]" />
          </>
        ) : (
          <>
            {/* Smooth contrast gradient on left for crystal-clear text readability */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/70 to-black/15" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/50" />
          </>
        )}
      </div>

      {/* Top Navbar */}
      <nav className="relative z-40 flex items-center justify-between px-6 py-5 sm:px-10 sm:py-7 md:px-16 md:py-8">
        {/* Brand Logo Header */}
        <div className="flex items-center gap-3">
          <div
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
              isLight
                ? "border-slate-900/10 bg-slate-900 text-white shadow-sm"
                : "border-white/15 bg-white text-slate-950 shadow-md"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3L4 20h3.2l1.6-3.6h6.4L16.8 20H20L12 3z" />
              <path d="M9.8 13.4L12 8.2l2.2 5.2" />
            </svg>
          </div>
          <div className="flex flex-col leading-none">
            <span
              className={`text-base sm:text-[17px] tracking-tight ${
                isLight ? "text-slate-900" : "text-white"
              }`}
            >
              <span className="font-bold">Aura</span>
              <span className="font-normal opacity-80">Academy</span>
            </span>
            <span className={`mt-1 text-[10px] font-medium tracking-[0.14em] uppercase ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              Academic Portal
            </span>
          </div>
        </div>

        {/* Center Nav Links */}
        <div
          className={`hidden lg:flex items-center gap-6 text-sm font-medium ${
            isLight ? "text-slate-600" : "text-neutral-300/90"
          }`}
        >
          <button
            onClick={() => setActiveView("dashboard")}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${FOCUS_RING} ${
              isLight ? "hover:text-slate-950" : "hover:text-white"
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveView("students")}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${FOCUS_RING} ${
              isLight ? "hover:text-slate-950" : "hover:text-white"
            }`}
          >
            Directory
          </button>
          <button
            onClick={() => setActiveView("gradebook")}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${FOCUS_RING} ${
              isLight ? "hover:text-slate-950" : "hover:text-white"
            }`}
          >
            Gradebook
          </button>
          {/* Navigate to Dedicated About Creator Section */}
          <button
            onClick={() => setActiveView("creator")}
            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer font-semibold ${FOCUS_RING} ${
              isLight ? "text-amber-600 hover:text-amber-700" : "text-amber-300/90 hover:text-amber-400"
            }`}
          >
            About Creator
          </button>
        </div>

        {/* Right Nav Action */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
            title={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-95 ${FOCUS_RING} ${
              isLight
                ? "bg-white/80 hover:bg-white border-slate-900/10 text-slate-700 shadow-sm"
                : "bg-white/[0.08] hover:bg-white/[0.15] border-white/15 text-slate-200"
            }`}
          >
            {isLight ? (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-600" />
                <span className="hidden sm:inline font-mono text-[11px]">Dark</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden sm:inline font-mono text-[11px]">Light</span>
              </>
            )}
          </button>

          <button
            onClick={() => {
              if (currentUser) {
                setActiveView("dashboard");
              } else {
                setActiveView("login");
              }
            }}
            className={`px-4 py-2 rounded-full text-xs font-semibold border backdrop-blur-md transition cursor-pointer flex items-center gap-1.5 ${FOCUS_RING} ${
              isLight
                ? "bg-white/85 hover:bg-white text-slate-900 border-slate-900/12 shadow-sm"
                : "bg-white/[0.08] hover:bg-white/[0.15] text-white border-white/15"
            }`}
          >
            <span>{currentUser ? "Access Portal" : "Sign In"}</span>
            <ArrowRight className={`h-3.5 w-3.5 ${isLight ? "text-slate-500" : "text-zinc-400"}`} />
          </button>
        </div>
      </nav>

      {/* Main Hero Section */}
      <div className="relative z-40 px-6 sm:px-10 md:px-16 py-10 max-w-5xl mb-6 md:mb-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
        >
          {/* Main Title with Aceternity CanvasText and Smooth Blur Flip Alternation */}
          <h1
            className={`text-4xl sm:text-5xl md:text-6xl lg:text-[4.5rem] font-semibold tracking-tight leading-[1.08] transition-colors ${
              isLight
                ? "text-slate-900 drop-shadow-[0_2px_16px_rgba(255,255,255,0.7)]"
                : "text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
            }`}
          >
            <span className="block">Student management</span>
            <span className="block mt-1">
              at{" "}
              <span
                role="button"
                tabIndex={0}
                onClick={() => setPhraseIndex((prev) => (prev + 1) % FLIP_PHRASES.length)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setPhraseIndex((prev) => (prev + 1) % FLIP_PHRASES.length);
                  }
                }}
                className={`inline-block align-baseline relative cursor-pointer rounded-lg ${FOCUS_RING}`}
                title="Click to flip phrase"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={FLIP_PHRASES[phraseIndex]}
                    initial={{
                      opacity: 0,
                      y: 16,
                      filter: "blur(6px)",
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      filter: "blur(0px)",
                    }}
                    exit={{
                      opacity: 0,
                      y: -16,
                      filter: "blur(6px)",
                    }}
                    transition={{
                      duration: 0.35,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    style={{
                      display: "inline-block",
                      verticalAlign: "baseline",
                    }}
                  >
                    <CanvasText
                      text={FLIP_PHRASES[phraseIndex]}
                      backgroundClassName={isLight ? "bg-blue-600" : "bg-blue-600 dark:bg-blue-700"}
                      colors={isLight ? LIGHT_FLIP_COLORS : FLIP_COLORS}
                      lineGap={4}
                      animationDuration={20}
                    />
                  </motion.span>
                </AnimatePresence>
              </span>
            </span>
          </h1>

          {/* Subtitle */}
          <p
            className={`mt-5 max-w-xl text-base sm:text-lg font-normal leading-relaxed transition-colors ${
              isLight
                ? "text-slate-700"
                : "text-slate-200/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]"
            }`}
          >
            Empower your institution with next-generation academic intelligence.
            Seamlessly manage students, attendance, grades, and campus operations—all in one unified platform.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 md:mt-10 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Signature Aceternity Button with Sliding Yellow Cube */}
            <button
              onClick={onEnterPortal}
              className={`group/button relative flex cursor-pointer items-center gap-2 rounded-lg border py-2.5 pr-5 pl-12 tracking-tight transition-all duration-300 active:scale-95 ${FOCUS_RING} ${
                isLight
                  ? "border-slate-900/15 bg-white/95 shadow-[0_8px_28px_rgba(15,23,42,0.12)] hover:shadow-[0_12px_34px_rgba(37,99,235,0.22)] hover:border-slate-900/25"
                  : "border-white/25 bg-black shadow-[0_0_25px_rgba(234,179,8,0.25)] hover:shadow-[0_0_35px_rgba(234,179,8,0.45)] hover:border-white/40"
              }`}
            >
              {/* Sliding Cube with 5x5 Micro Matrix */}
              <div className="absolute inset-y-0 left-1.5 z-40 my-auto flex size-8 flex-col items-center justify-center gap-px rounded-[6px] bg-yellow-500 transition-all duration-500 ease-out group-hover/button:left-[calc(100%-2.4rem)] group-hover/button:rotate-180 group-hover/button:transform shadow-md">
                <div className="flex flex-col gap-0.5">
                  {[0, 1, 2, 3, 4].map((row) => (
                    <div key={row} className="flex gap-0.5">
                      {[0, 1, 2, 3, 4].map((col) => {
                        const isLit =
                          (row === 2) ||
                          (row === 1 && col === 3) ||
                          (row === 3 && col === 3) ||
                          (row === 0 && col === 2) ||
                          (row === 4 && col === 2);
                        return (
                          <span
                            key={col}
                            className={`inline-block size-[3px] shrink-0 rounded-full ${
                              isLit
                                ? "animate-pulse bg-white duration-200 ease-linear"
                                : "bg-white/25"
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Glowing inset wipe effect */}
              <div
                className={`absolute -inset-px rounded-lg transition-[clip-path] duration-400 ease-out [clip-path:inset(0_100%_0_0)] group-hover/button:[clip-path:inset(0_0%_0_0)] ${
                  isLight ? "bg-blue-500/10" : "bg-white/20"
                }`}
              />

              <span
                className={`inline-block font-semibold text-sm transition-transform duration-400 group-hover/button:-translate-x-8 ${
                  isLight ? "text-slate-900" : "text-white"
                }`}
              >
                Launch Portal
              </span>
            </button>

            {/* Secondary Link CTA */}
            <button
              onClick={onExploreStudents}
              className={`text-sm font-medium transition-colors flex items-center gap-1.5 px-3 py-2 rounded-lg cursor-pointer ${FOCUS_RING} ${
                isLight
                  ? "text-slate-700 hover:text-slate-950 hover:bg-slate-900/[0.05]"
                  : "text-neutral-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Explore Student Directory <ArrowRight className={`h-4 w-4 ${isLight ? "text-slate-500" : "text-neutral-400"}`} />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
