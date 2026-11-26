import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export const Tabs = ({
  tabs: propTabs,
  containerClassName,
  activeTabClassName,
  tabClassName,
  contentClassName,
  onChange,
}) => {
  const [active, setActive] = useState(propTabs[0]);

  const moveSelectedTabToTop = (idx) => {
    const newTabs = [...propTabs];
    const selectedTab = newTabs.splice(idx, 1);
    newTabs.unshift(selectedTab[0]);
    setActive(newTabs[0]);
    if (onChange) onChange(newTabs[0]);
  };

  return (
    <>
      <div
        className={cn(
          "flex flex-row items-center justify-start [perspective:1000px] relative overflow-auto sm:overflow-visible no-visible-scrollbar max-w-full w-full gap-2 p-1.5 bg-zinc-900/60 border border-white/10 rounded-2xl backdrop-blur-xl",
          containerClassName
        )}
      >
        {propTabs.map((tab, idx) => (
          <button
            key={tab.title}
            onClick={() => {
              moveSelectedTabToTop(idx);
            }}
            className={cn(
              "relative px-4 py-2 rounded-xl text-sm font-medium transition-colors duration-200 flex items-center gap-2",
              active.value === tab.value ? "text-white" : "text-slate-400 hover:text-slate-200",
              tabClassName
            )}
            style={{
              transformStyle: "preserve-3d",
            }}
          >
            {active.value === tab.value && (
              <motion.div
                layoutId="activeTabPill"
                transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                className={cn(
                  "absolute inset-0 bg-electric-blue rounded-xl shadow-[0_0_20px_rgba(0,153,255,0.4)]",
                  activeTabClassName
                )}
              />
            )}

            <span className="relative z-10 flex items-center gap-2">
              {tab.icon}
              {tab.title}
            </span>
          </button>
        ))}
      </div>
      <div className={cn("mt-4 w-full", contentClassName)}>
        {active.content}
      </div>
    </>
  );
};
