import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// Supported character set on mechanical split-flap display
const CHAR_SET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:!?-+/&#$%";

// Color palettes matching the Vestaboard split-flap aesthetic during flip transitions
const DARK_COLOR_VARIANTS = [
  { bg: "bg-[#141416]", text: "text-[#f8fafc]" }, // Crisp dark obsidian
  { bg: "bg-[#dc2626]", text: "text-white" },       // Vestaboard Crimson Red
  { bg: "bg-[#2563eb]", text: "text-white" },       // Vestaboard Electric Blue
  { bg: "bg-[#ea580c]", text: "text-white" },       // Vestaboard Tangerine Orange
  { bg: "bg-[#f59e0b]", text: "text-black font-black" }, // Vestaboard Amber Gold
  { bg: "bg-[#f8fafc]", text: "text-black font-black" }, // White Accent
];

const LIGHT_COLOR_VARIANTS = [
  { bg: "bg-[#f8fafc]", text: "text-slate-900" },   // Crisp matte ceramic white
  { bg: "bg-[#dc2626]", text: "text-white" },       // Vestaboard Crimson Red
  { bg: "bg-[#2563eb]", text: "text-white" },       // Vestaboard Electric Blue
  { bg: "bg-[#ea580c]", text: "text-white" },       // Vestaboard Tangerine Orange
  { bg: "bg-[#f59e0b]", text: "text-slate-950 font-black" }, // Vestaboard Amber Gold
  { bg: "bg-[#0f172a]", text: "text-white font-black" },     // Deep Obsidian Accent
];

const FlapTile = ({
  targetChar = " ",
  delay = 0,
  isLight = false,
}) => {
  const [displayChar, setDisplayChar] = useState(" ");
  const [topVariantIdx, setTopVariantIdx] = useState(0);
  const [bottomVariantIdx, setBottomVariantIdx] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const timerRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    let target = targetChar.toUpperCase();
    if (!CHAR_SET.includes(target)) target = " ";

    // Blank tiles remain completely pristine
    if (target === " ") {
      setDisplayChar(" ");
      setTopVariantIdx(0);
      setBottomVariantIdx(0);
      setIsFlipping(false);
      return;
    }

    // Active text tile: starts flipping along the cascade wave
    timerRef.current = setTimeout(() => {
      // Natural 7 to 10 flip steps to land on target
      const totalSteps = Math.floor(Math.random() * 4) + 7;
      let currentStep = 0;
      setIsFlipping(true);

      intervalRef.current = setInterval(() => {
        currentStep++;
        const isFinal = currentStep >= totalSteps;

        if (isFinal) {
          // Locks into the final target character cleanly
          setDisplayChar(target);
          setTopVariantIdx(0);
          setBottomVariantIdx(0);
          setIsFlipping(false);
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        } else {
          // Mid-transition: scramble through chars with signature color flaps
          const randChar = CHAR_SET[Math.floor(Math.random() * (CHAR_SET.length - 1)) + 1];
          const hasColorTop = Math.random() < 0.28;
          const hasColorBottom = Math.random() < 0.28;
          const variantCount = DARK_COLOR_VARIANTS.length;

          setDisplayChar(randChar);
          setTopVariantIdx(hasColorTop ? Math.floor(Math.random() * (variantCount - 1)) + 1 : 0);
          setBottomVariantIdx(hasColorBottom ? Math.floor(Math.random() * (variantCount - 1)) + 1 : 0);
        }
      }, 48); // Smooth 48ms mechanical cadence
    }, delay * 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [targetChar, delay]);

  const variants = isLight ? LIGHT_COLOR_VARIANTS : DARK_COLOR_VARIANTS;
  const topColor = variants[topVariantIdx] || variants[0];
  const bottomColor = variants[bottomVariantIdx] || variants[0];

  return (
    <div
      className={cn(
        "relative w-[18px] h-[34px] sm:w-[26px] sm:h-[48px] md:w-[32px] md:h-[58px] lg:w-[36px] lg:h-[64px] rounded-[4px] sm:rounded-[5px] border shadow-sm select-none overflow-hidden flex flex-col justify-between transition-colors duration-200",
        isLight ? "bg-[#e2e8f0] border-slate-300/80" : "bg-[#111113] border-[#222226]"
      )}
    >
      {/* Top Half Flap */}
      <div
        className={cn(
          "relative w-full h-[calc(50%-0.75px)] rounded-t-[3px] flex items-end justify-center overflow-hidden border-b transition-colors duration-100",
          isLight ? "border-slate-300/90" : "border-black/95",
          topColor.bg
        )}
      >
        {/* Top recessed tab notch */}
        <div
          className={cn(
            "absolute top-0.5 inset-x-1.5 sm:inset-x-2 h-1 rounded-b-sm pointer-events-none",
            isLight ? "bg-slate-900/[0.08]" : "bg-black/50"
          )}
        />

        <span
          className={cn(
            "translate-y-1/2 font-mono font-extrabold text-xs sm:text-lg md:text-xl lg:text-2xl leading-none uppercase tracking-tight",
            topColor.text
          )}
        >
          {displayChar}
        </span>
      </div>

      {/* Center Dividing Slit */}
      <div
        className={cn(
          "w-full h-[1.5px] z-20",
          isLight
            ? "bg-slate-300 shadow-[0_0.5px_0_rgba(255,255,255,0.85)]"
            : "bg-[#050505] shadow-[0_0.5px_0_rgba(255,255,255,0.08)]"
        )}
      />

      {/* Bottom Half Flap */}
      <div
        className={cn(
          "relative w-full h-[calc(50%-0.75px)] rounded-b-[3px] flex items-start justify-center overflow-hidden transition-colors duration-100",
          bottomColor.bg
        )}
      >
        <span
          className={cn(
            "-translate-y-1/2 font-mono font-extrabold text-xs sm:text-lg md:text-xl lg:text-2xl leading-none uppercase tracking-tight",
            bottomColor.text
          )}
        >
          {displayChar}
        </span>

        {/* 3 Horizontal embossed ridges at the bottom */}
        <div className="absolute bottom-1 sm:bottom-1.5 inset-x-1 sm:inset-x-1.5 flex flex-col gap-[1.5px] pointer-events-none opacity-30">
          <div className={cn("h-[0.5px]", isLight ? "bg-slate-900/25" : "bg-white/25")} />
          <div className={cn("h-[0.5px]", isLight ? "bg-slate-900/25" : "bg-white/25")} />
          <div className={cn("h-[0.5px]", isLight ? "bg-slate-900/25" : "bg-white/25")} />
        </div>
      </div>

      {/* 3D Flip Shutter effect */}
      {isFlipping && (
        <div
          className={cn(
            "absolute inset-0 pointer-events-none transition-opacity",
            isLight ? "bg-slate-900/[0.04]" : "bg-white/[0.05]"
          )}
        />
      )}
    </div>
  );
};

export const TextFlippingBoard = ({
  text = "",
  rows = 8,
  cols = 22,
  isLight = false,
  className,
}) => {
  const lines = text.split("\n");

  // Center lines vertically & horizontally within the 22x8 matrix
  const matrix = Array.from({ length: rows }, (_, rIdx) => {
    const lineOffset = Math.floor((rows - lines.length) / 2);
    const lineIndex = rIdx - lineOffset;
    const currentLine = (lineIndex >= 0 && lineIndex < lines.length) ? lines[lineIndex] : "";

    const padStart = Math.max(0, Math.floor((cols - currentLine.length) / 2));
    const padded = " ".repeat(padStart) + currentLine;
    const fullRow = padded.padEnd(cols, " ").slice(0, cols);

    return fullRow.split("");
  });

  return (
    <div
      className={cn(
        "rounded-[22px] sm:rounded-[32px] border p-3.5 sm:p-6 md:p-8 flex flex-col gap-1 sm:gap-1.5 select-none relative overflow-hidden transition-colors duration-300",
        isLight
          ? "bg-white/95 border-slate-900/[0.08] shadow-[0_25px_70px_rgba(15,23,42,0.14)]"
          : "bg-[#0b0b0d] border-white/[0.08] shadow-[0_25px_80px_rgba(0,0,0,0.95)]",
        className
      )}
    >
      {/* Outer bezel frame highlight */}
      <div
        className={cn(
          "absolute inset-0 rounded-[22px] sm:rounded-[32px] pointer-events-none border",
          isLight ? "border-white/90" : "border-white/[0.04]"
        )}
      />

      {/* Grid of mechanical flap tiles with a smooth left-to-right sweep wave */}
      {matrix.map((row, rIdx) => (
        <div key={rIdx} className="flex gap-1 sm:gap-1.5 justify-center">
          {row.map((char, cIdx) => (
            <FlapTile
              key={`${rIdx}-${cIdx}`}
              targetChar={char}
              isLight={isLight}
              // Smooth left-to-right cascade wave across columns
              delay={(cIdx * 0.04) + (rIdx * 0.03)}
            />
          ))}
        </div>
      ))}
    </div>
  );
};
