import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import React, { useState } from "react";

export const HoverEffect = ({ items, className, renderItem }) => {
  let [hoveredIndex, setHoveredIndex] = useState(null);

  return (
    <div
      className={cn(
        "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 py-4 gap-4",
        className
      )}
    >
      {items.map((item, idx) => (
        <div
          key={item?.id || idx}
          className="relative group block p-2 h-full w-full"
          onMouseEnter={() => setHoveredIndex(idx)}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <AnimatePresence>
            {hoveredIndex === idx && (
              <motion.span
                className="absolute inset-0 h-full w-full bg-gradient-to-r from-electric-blue/15 via-blue-600/20 to-electric-blue/15 block rounded-3xl shadow-[0_0_25px_rgba(0,153,255,0.15)]"
                layoutId="hoverBackground"
                initial={{ opacity: 0 }}
                animate={{
                  opacity: 1,
                  transition: { duration: 0.15 },
                }}
                exit={{
                  opacity: 0,
                  transition: { duration: 0.15, delay: 0.2 },
                }}
              />
            )}
          </AnimatePresence>
          {renderItem ? (
            renderItem(item, idx)
          ) : (
            <div className="rounded-2xl h-full w-full p-4 overflow-hidden bg-[#040a17]/90 border border-white/10 group-hover:border-electric-blue/50 relative z-20 backdrop-blur-xl transition duration-200">
              <div className="relative z-50">
                <div className="p-4">{item.content}</div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
