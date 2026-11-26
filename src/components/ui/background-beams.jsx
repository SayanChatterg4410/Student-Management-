import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export const BackgroundBeams = ({ className }) => {
  return (
    <div
      className={cn(
        "absolute inset-0 pointer-events-none [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)] overflow-hidden",
        className
      )}
    >
      <div className="absolute inset-0 bg-dot-pattern opacity-30" />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        transition={{ duration: 1.5 }}
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-tr from-purple-600/30 via-indigo-600/20 to-blue-500/10 blur-[130px] rounded-full pointer-events-none"
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        transition={{ duration: 2, delay: 0.3 }}
        className="absolute bottom-0 right-10 w-[600px] h-[400px] bg-gradient-to-tl from-cyan-600/20 via-sky-600/10 to-transparent blur-[120px] rounded-full pointer-events-none"
      />
    </div>
  );
};
