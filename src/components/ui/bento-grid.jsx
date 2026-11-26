import { cn } from "@/lib/utils";
import React from "react";

export const BentoGrid = ({ className, children }) => {
  return (
    <div
      className={cn(
        "grid md:auto-rows-[18rem] grid-cols-1 md:grid-cols-3 gap-4 max-w-7xl mx-auto",
        className
      )}
    >
      {children}
    </div>
  );
};

export const BentoGridItem = ({
  className,
  title,
  description,
  header,
  icon,
  onClick,
  footer,
}) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        "row-span-1 rounded-2xl group/bento hover:shadow-2xl transition duration-200 shadow-input dark:shadow-none p-4 bg-black/60 border border-white/10 justify-between flex flex-col space-y-4 hover:border-cyan-400/50 hover:shadow-[0_0_25px_rgba(0,245,212,0.15)] backdrop-blur-xl relative overflow-hidden",
        onClick && "cursor-pointer",
        className
      )}
    >
      {/* Subtle hover gradient glow */}
      <div className="absolute -inset-px bg-gradient-to-r from-cyan-500/0 via-cyan-500/15 to-purple-500/0 opacity-0 group-hover/bento:opacity-100 transition duration-500 rounded-2xl pointer-events-none" />

      {header}
      <div className="group-hover/bento:translate-x-1 transition duration-200 relative z-10">
        <div className="flex items-center gap-2 mb-2">
          {icon}
          <div className="font-sans font-bold text-slate-100 text-base">
            {title}
          </div>
        </div>
        <div className="font-sans font-normal text-slate-400 text-xs line-clamp-2">
          {description}
        </div>
        {footer && <div className="mt-3 pt-2 border-t border-white/5">{footer}</div>}
      </div>
    </div>
  );
};
