import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * CanvasRevealEffect
 * High-performance 2D canvas matrix that generates the shimmering
 * digital dot pattern under the spotlight cursor.
 */
export const CanvasRevealEffect = ({
  animationSpeed = 3,
  opacities = [0.3, 0.4, 0.5, 0.6, 0.8, 0.9, 1],
  colors = [
    [59, 130, 246],
    [139, 92, 246],
  ],
  containerClassName,
  dotSize = 3
}) => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId;
    let isRunning = true;

    const dpr = Math.min(Math.max(1, window.devicePixelRatio || 1), 2);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      canvas.style.width = `${Math.floor(rect.width)}px`;
      canvas.style.height = `${Math.floor(rect.height)}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    // Spacing between dots in CSS pixels
    const gap = Math.max(10, dotSize * 3.5);

    let start = performance.now();

    const render = (now) => {
      if (!isRunning) return;
      const elapsed = (now - start) / 1000;
      const rect = container.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      ctx.clearRect(0, 0, w, h);

      const cols = Math.ceil(w / gap) + 1;
      const rows = Math.ceil(h / gap) + 1;

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * gap;
          const y = j * gap;

          // Pseudo-random pseudo-harmonic wave for dynamic shimmering
          const seed = i * 49.37 + j * 73.19;
          const phase = Math.sin(seed + elapsed * animationSpeed * 0.8);
          const phase2 = Math.cos(seed * 0.7 - elapsed * animationSpeed * 0.6);
          const combined = (phase + phase2 + 2) / 4; // 0..1

          const opacityIndex = Math.floor(combined * opacities.length) % opacities.length;
          const alpha = opacities[opacityIndex];

          const colorIndex = (i + j + Math.floor(elapsed * 0.5)) % colors.length;
          const [r, g, b] = colors[colorIndex];

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
          ctx.fillRect(x, y, dotSize, dotSize);
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      isRunning = false;
      cancelAnimationFrame(animationFrameId);
      ro.disconnect();
    };
  }, [animationSpeed, colors, dotSize, opacities]);

  return (
    <div
      ref={containerRef}
      className={cn("h-full w-full relative overflow-hidden", containerClassName)}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full pointer-events-none"
      />
    </div>
  );
};
