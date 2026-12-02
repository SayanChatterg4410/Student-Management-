import React from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Crown,
  Code2,
  Server,
  Sun,
  Moon,
} from "lucide-react";
import { useStudentSystem } from "@/context/StudentContext";
import { FOCUS_RING } from "@/components/ui/modalTokens";
import { getSafeAvatar, generateInitialsAvatar } from "@/lib/avatar";
import SpotlightCard from "@/components/SpotlightCard";

const CREATORS = [
  {
    rank: "01",
    name: "Subhajit Banerjee",
    role: "Team Leader",
    summary: "System architecture, institutional workflows, and overall project direction.",
    photo: "/team/subhajit-banerjee.jpg",
    photoPosition: "object-[50%_18%] scale-115",
    avatarRole: "admin",
    icon: Crown,
    ringDark: "from-amber-400/70 via-yellow-300/40 to-amber-600/60",
    ringLight: "from-amber-500/80 via-amber-300/60 to-orange-400/70",
    accentDark: "text-amber-300 border-amber-400/30 bg-amber-400/10",
    accentLight: "text-amber-700 border-amber-500/30 bg-amber-50",
    badgeBgDark: "bg-[#0d111d] text-amber-400 border-amber-400/40",
    badgeBgLight: "bg-white text-amber-600 border-amber-500/35",
  },
  {
    rank: "02",
    name: "Sayan Chatterjee",
    role: "Frontend Dev & Testing",
    summary: "Interface craft, Light & Dark theming, interactive flows, and quality assurance.",
    photo: "/team/sayan-chatterjee.jpg",
    photoPosition: "object-[50%_20%] origin-[20%_22%] scale-125",
    avatarRole: "scholar",
    icon: Code2,
    ringDark: "from-sky-400/75 via-blue-400/45 to-indigo-500/60",
    ringLight: "from-blue-600/80 via-sky-400/60 to-indigo-500/70",
    accentDark: "text-sky-300 border-sky-400/30 bg-sky-400/10",
    accentLight: "text-blue-700 border-blue-500/30 bg-blue-50",
    badgeBgDark: "bg-[#0d111d] text-sky-400 border-sky-400/40",
    badgeBgLight: "bg-white text-blue-600 border-blue-500/35",
  },
  {
    rank: "03",
    name: "Arindam Mallik",
    role: "Backend Dev",
    summary: "Data modeling, authentication security, API reliability, and server performance.",
    avatarRole: "faculty",
    icon: Server,
    ringDark: "from-emerald-400/75 via-teal-400/45 to-emerald-600/60",
    ringLight: "from-emerald-600/80 via-teal-400/60 to-emerald-500/70",
    accentDark: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10",
    accentLight: "text-emerald-700 border-emerald-500/30 bg-emerald-50",
    badgeBgDark: "bg-[#0d111d] text-emerald-400 border-emerald-400/40",
    badgeBgLight: "bg-white text-emerald-600 border-emerald-500/35",
  },
];

export const AboutCreator = () => {
  const { setActiveView, isLight, toggleTheme } = useStudentSystem();

  return (
    <div
      className={`relative w-full min-h-screen overflow-y-auto flex flex-col justify-between select-none transition-colors duration-300 ${
        isLight ? "bg-[#eef4fc] text-slate-900" : "bg-black text-slate-100"
      }`}
    >
      {/* Universal Cosmic Starry Background */}
      <picture
        className={`pointer-events-none absolute inset-0 z-0 transition-all duration-500 ${
          isLight ? "opacity-30 brightness-125 contrast-90 saturate-90" : "opacity-60"
        }`}
      >
        <source srcSet="/hero-bg.avif" type="image/avif" />
        <source srcSet="/hero-bg.webp" type="image/webp" />
        <img
          src="/hero-bg.jpg"
          alt=""
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      </picture>
      <div
        className={`pointer-events-none absolute inset-0 z-0 ${
          isLight
            ? "bg-gradient-to-b from-[#eef4fc]/90 via-[#f4f8ff]/82 to-[#eef4fc]/95"
            : "bg-gradient-to-b from-[#000000]/85 via-[#02050b]/80 to-[#000000]/95"
        }`}
      />

      {/* Ambient Spotlight Rays */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden w-full h-full">
        {/* Main Electric Blue Ray */}
        <div
          style={{
            transform: "translateY(-300px) rotate(-45deg)",
            width: "650px",
            height: "1700px",
            background: isLight
              ? "radial-gradient(68.54% 68.72% at 55.02% 31.46%, rgba(37, 99, 235, 0.14) 0%, rgba(56, 189, 248, 0.08) 50%, transparent 80%)"
              : "radial-gradient(68.54% 68.72% at 55.02% 31.46%, rgba(0, 153, 255, 0.22) 0%, rgba(37, 99, 235, 0.08) 50%, transparent 80%)",
            filter: "blur(32px)",
            borderRadius: "50%",
          }}
          className="absolute top-0 left-12 md:left-44"
        />
        {/* Secondary Beam */}
        <div
          style={{
            transform: "rotate(-45deg) translate(6%, -42%)",
            transformOrigin: "top left",
            width: "320px",
            height: "1700px",
            background: isLight
              ? "radial-gradient(50% 50% at 50% 50%, rgba(245, 158, 11, 0.12) 0%, rgba(251, 191, 36, 0.04) 80%, transparent 100%)"
              : "radial-gradient(50% 50% at 50% 50%, rgba(251, 191, 36, 0.12) 0%, rgba(245, 158, 11, 0.04) 80%, transparent 100%)",
            filter: "blur(24px)",
            borderRadius: "50%",
          }}
          className="absolute top-0 left-12 md:left-44"
        />
      </div>

      {/* Top Navbar */}
      <nav
        className={`relative z-40 flex items-center justify-between px-6 py-5 sm:px-10 sm:py-6 md:px-16 border-b backdrop-blur-xl transition-colors ${
          isLight
            ? "border-slate-900/10 bg-white/75"
            : "border-white/[0.08] bg-[#02050b]/70"
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveView("landing")}
          className={`flex items-center gap-3 cursor-pointer hover:opacity-90 transition text-left rounded-xl ${FOCUS_RING}`}
        >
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
        </button>

        {/* Right CTA */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
            title={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-95 ${FOCUS_RING} ${
              isLight
                ? "bg-white/85 hover:bg-white border-slate-900/10 text-slate-700 shadow-sm"
                : "bg-white/[0.08] hover:bg-white/[0.14] border-white/15 text-slate-200"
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
            type="button"
            onClick={() => setActiveView("landing")}
            className={`px-4 py-2 rounded-full text-xs font-semibold border backdrop-blur-md flex items-center gap-1.5 transition active:scale-95 cursor-pointer ${FOCUS_RING} ${
              isLight
                ? "bg-white/85 hover:bg-white text-slate-800 border-slate-900/12 shadow-sm"
                : "bg-white/[0.08] hover:bg-white/[0.14] text-white border-white/15"
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to Hero</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView("dashboard")}
            className={`px-4 sm:px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-[0_0_20px_rgba(37,99,235,0.4)] flex items-center gap-1.5 transition active:scale-95 cursor-pointer ${FOCUS_RING}`}
          >
            <span>Launch Portal</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </nav>

      {/* Main Center Spotlight Content */}
      <div className="relative z-20 flex-1 flex flex-col justify-center items-center px-6 sm:px-12 py-12 max-w-5xl mx-auto w-full my-auto">
        {/* Creator Attribution Pill */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-semibold mb-6 backdrop-blur-md font-mono ${
            isLight
              ? "bg-blue-600/10 border-blue-600/25 text-blue-700 shadow-sm"
              : "bg-electric-blue/10 border-electric-blue/30 text-electric-blue shadow-[0_0_15px_rgba(0,153,255,0.2)]"
          }`}
        >
          <Sparkles className={`h-3.5 w-3.5 ${isLight ? "text-blue-600" : "text-electric-blue"}`} />
          <span>ARCHITECTED BY TEAM AURAACADEMY</span>
        </motion.div>

        {/* Main Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className={`bg-clip-text text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-tight pb-1 text-transparent text-center ${
            isLight
              ? "bg-gradient-to-b from-slate-950 via-slate-900 to-slate-600"
              : "bg-gradient-to-b from-white via-white to-slate-400 drop-shadow-md"
          }`}
        >
          Engineered for Campus Intelligence
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className={`mt-4 mb-12 text-center text-sm sm:text-base md:text-lg font-normal max-w-2xl leading-relaxed ${
            isLight ? "text-slate-600" : "text-slate-300"
          }`}
        >
          Meet the builders behind AuraAcademy—crafted with care for seamless scholar directories, live attendance telemetry, transcripts, and campus operations.
        </motion.p>

        {/* Circular Profile Image Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl"
        >
          {CREATORS.map((member, index) => {
            const RoleIcon = member.icon;
            const avatarSrc = getSafeAvatar(member.photo, member.name, member.avatarRole);
            const spotlightColor =
              index === 0
                ? isLight
                  ? "rgba(217, 119, 6, 0.28)"
                  : "rgba(251, 191, 36, 0.24)"
                : isLight
                ? "rgba(37, 99, 235, 0.28)"
                : "rgba(56, 189, 248, 0.28)";
            return (
              <SpotlightCard
                key={member.name}
                theme={isLight ? "light" : "dark"}
                spotlightColor={spotlightColor}
                intensity={isLight ? 0.34 : 0.22}
                spotlightSize={260}
                softness={0.82}
                borderGlow={0.55}
                proximity={90}
                smoothing={0.35}
                style={{
                  "--spotlight-card-surface": isLight
                    ? "rgba(255, 255, 255, 0.8)"
                    : "rgba(4, 10, 23, 0.85)",
                  "--spotlight-card-border": isLight
                    ? "rgba(15, 23, 42, 0.08)"
                    : "rgba(255, 255, 255, 0.14)",
                }}
                className={`group flex flex-col items-center text-center p-7 sm:p-8 rounded-3xl backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 ${
                  isLight
                    ? "bg-white/80 hover:bg-white/95 hover:shadow-[0_18px_40px_rgba(37,99,235,0.14)]"
                    : "bg-[#040a17]/85 hover:bg-[#07111F]/95 hover:shadow-[0_18px_40px_rgba(0,153,255,0.16)]"
                }`}
              >
                {/* Subtle cyan/blue + gold hairline accent */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 left-10 right-10 h-px bg-gradient-to-r from-sky-400/0 via-amber-400/35 to-blue-500/0 opacity-60 group-hover:opacity-100 transition-opacity duration-300`}
                />
                {/* Circular Profile Avatar with Gradient Ring & Role Emblem */}
                <div className="relative mb-5">
                  <div
                    className={`p-1 rounded-full bg-gradient-to-tr transition-transform duration-300 group-hover:scale-105 ${
                      isLight ? member.ringLight : member.ringDark
                    }`}
                  >
                    <div
                      className={`h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden border-2 ${
                        isLight ? "border-white bg-slate-100" : "border-[#040a17] bg-[#07111F]"
                      }`}
                    >
                      <img
                        src={avatarSrc}
                        alt={member.name}
                        onError={(e) => {
                          e.currentTarget.src = generateInitialsAvatar(member.name, member.avatarRole);
                        }}
                        className={`h-full w-full rounded-full object-cover ${member.photoPosition || "object-center"}`}
                      />
                    </div>
                  </div>
                  <div
                    className={`absolute bottom-1 right-1 h-9 w-9 rounded-full border flex items-center justify-center shadow-md ${
                      isLight ? member.badgeBgLight : member.badgeBgDark
                    }`}
                    title={member.role}
                  >
                    <RoleIcon className="h-4 w-4" />
                  </div>
                </div>

                {/* Role Badge */}
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full border text-[10px] font-mono uppercase tracking-widest mb-3 ${
                    isLight ? member.accentLight : member.accentDark
                  }`}
                >
                  {member.rank} • {member.role}
                </span>

                {/* Name */}
                <h2
                  className={`text-lg sm:text-xl font-bold tracking-tight ${
                    isLight ? "text-slate-900" : "text-white"
                  }`}
                >
                  {member.name}
                </h2>

                {/* Bio */}
                <p
                  className={`mt-2 text-xs sm:text-sm font-normal leading-relaxed max-w-xs ${
                    isLight ? "text-slate-600" : "text-slate-400"
                  }`}
                >
                  {member.summary}
                </p>
              </SpotlightCard>
            );
          })}
        </motion.div>
      </div>

      {/* Clean Full-Screen Footer */}
      <footer
        className={`relative z-30 px-6 py-5 border-t text-center text-xs backdrop-blur-md transition-colors ${
          isLight
            ? "border-slate-900/10 text-slate-600 bg-white/50"
            : "border-white/10 text-slate-400"
        }`}
      >
        AuraAcademy • Subhajit Banerjee · Sayan Chatterjee · Arindam Mallik • Full-Stack Engineering 2026
      </footer>
    </div>
  );
};
