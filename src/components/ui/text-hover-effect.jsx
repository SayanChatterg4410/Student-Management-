import React, { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";

export const TextHoverEffect = ({
  text = "AURA",
  duration = 0.3,
  className = "",
  automaticGlobalTracking = true,
}) => {
  const svgRef = useRef(null);
  const [cursor, setCursor] = useState({ x: null, y: null });
  const [hovered, setHovered] = useState(false);
  const [maskPosition, setMaskPosition] = useState({ cx: "50%", cy: "50%" });

  useEffect(() => {
    if (cursor.x !== null && cursor.y !== null && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const cxPercentage = ((cursor.x - rect.left) / rect.width) * 100;
      const cyPercentage = ((cursor.y - rect.top) / rect.height) * 100;
      setMaskPosition({
        cx: `${cxPercentage}%`,
        cy: `${cyPercentage}%`,
      });
    }
  }, [cursor]);

  useEffect(() => {
    if (!automaticGlobalTracking) return;

    const handleWindowMouseMove = (e) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const cxPercentage = ((e.clientX - rect.left) / rect.width) * 100;
      const cyPercentage = ((e.clientY - rect.top) / rect.height) * 100;
      
      setMaskPosition({
        cx: `${cxPercentage}%`,
        cy: `${cyPercentage}%`,
      });

      // Active when hovering within or nearby the bounds
      const isNearby =
        e.clientX >= rect.left - 120 &&
        e.clientX <= rect.right + 120 &&
        e.clientY >= rect.top - 120 &&
        e.clientY <= rect.bottom + 120;

      setHovered(isNearby);
    };

    window.addEventListener("mousemove", handleWindowMouseMove);
    return () => window.removeEventListener("mousemove", handleWindowMouseMove);
  }, [automaticGlobalTracking]);

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      viewBox="0 0 300 100"
      xmlns="http://www.w3.org/2000/svg"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={(e) => setCursor({ x: e.clientX, y: e.clientY })}
      className={`select-none w-full h-full ${className}`}
    >
      <defs>
        <linearGradient
          id="textGradient"
          gradientUnits="userSpaceOnUse"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#ff007f" />
          <stop offset="20%" stopColor="#ff5500" />
          <stop offset="40%" stopColor="#ffea00" />
          <stop offset="60%" stopColor="#00f5d4" />
          <stop offset="80%" stopColor="#00bbf9" />
          <stop offset="100%" stopColor="#b5179e" />
        </linearGradient>

        <motion.radialGradient
          id="revealMask"
          gradientUnits="userSpaceOnUse"
          r="38%"
          animate={maskPosition}
          transition={{ duration: duration ?? 0, ease: "easeOut" }}
        >
          <stop offset="0%" stopColor="white" />
          <stop offset="100%" stopColor="black" />
        </motion.radialGradient>

        <mask id="textMask">
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="url(#revealMask)"
          />
        </mask>

        <filter id="auraglow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur2" />
          <feMerge>
            <feMergeNode in="blur2" />
            <feMergeNode in="blur1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background Soft Glow Outline */}
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.4"
        className="font-black tracking-widest fill-transparent text-7xl font-sans"
        style={{
          stroke: "rgba(255, 255, 255, 0.15)",
          opacity: hovered ? 0.9 : 0.45,
          transition: "opacity 0.3s ease",
        }}
      >
        {text}
      </text>

      {/* Initial Motion Stroke Outline Animation */}
      <motion.text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.45"
        className="font-black tracking-widest fill-transparent text-7xl font-sans"
        style={{ stroke: "rgba(255, 255, 255, 0.28)" }}
        initial={{ strokeDashoffset: 1000, strokeDasharray: 1000 }}
        animate={{
          strokeDashoffset: 0,
          strokeDasharray: 1000,
        }}
        transition={{
          duration: 3.2,
          ease: "easeInOut",
        }}
      >
        {text}
      </motion.text>

      {/* Dynamic Hover Mask Revealing Vibrant Ultra-Bright Iridescent Gradient */}
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        stroke="url(#textGradient)"
        strokeWidth="1.1"
        mask="url(#textMask)"
        filter="url(#auraglow)"
        className="font-black tracking-widest fill-transparent text-7xl font-sans"
      >
        {text}
      </text>
    </svg>
  );
};

export default TextHoverEffect;
