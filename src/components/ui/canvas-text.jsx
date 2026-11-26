import React, { useEffect, useRef, useState, useCallback } from "react";
import { cn } from "@/lib/utils";

function resolveColor(color) {
  if (color && typeof color === "string" && color.startsWith("var(")) {
    const varName = color.slice(4, -1).trim();
    const resolved = getComputedStyle(document.documentElement)
      .getPropertyValue(varName)
      .trim();
    return resolved || color;
  }
  return color;
}

export function CanvasText({
  text,
  className = "",
  backgroundClassName = "bg-blue-600 dark:bg-blue-700",
  colors = [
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
  ],
  animationDuration = 20,
  lineWidth = 1.5,
  lineGap = 4,
  curveIntensity = 60,
  overlay = false,
}) {
  const canvasRef = useRef(null);
  const textRef = useRef(null);
  const baselineRef = useRef(null);
  const bgRef = useRef(null);
  const animationRef = useRef(0);
  const startTimeRef = useRef(0);
  const [bgColor, setBgColor] = useState("#1d4ed8");
  const [resolvedColors, setResolvedColors] = useState([]);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0, baselineOffset: 0 });
  const [font, setFont] = useState("");

  // Padding around text to prevent ANY descender or ascender clipping
  const paddingX = 16;
  const paddingY = 32;

  const updateColors = useCallback(() => {
    if (bgRef.current) {
      const computed = window.getComputedStyle(bgRef.current);
      if (
        computed.backgroundColor &&
        computed.backgroundColor !== "rgba(0, 0, 0, 0)" &&
        computed.backgroundColor !== "transparent"
      ) {
        setBgColor(computed.backgroundColor);
      }
    }
    const resolved = (colors || []).map(resolveColor);
    setResolvedColors(resolved);
  }, [colors]);

  useEffect(() => {
    updateColors();

    const observer = new MutationObserver(updateColors);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, [updateColors]);

  useEffect(() => {
    const textEl = textRef.current;
    const baseEl = baselineRef.current;
    if (!textEl) return;

    const updateDimensions = () => {
      const computed = window.getComputedStyle(textEl);
      const measuredW = Math.ceil(textEl.offsetWidth || textEl.getBoundingClientRect().width);
      const measuredH = Math.ceil(textEl.offsetHeight || textEl.getBoundingClientRect().height);

      let bOffset = 0;
      if (baseEl && baseEl.offsetTop > 0) {
        bOffset = baseEl.offsetTop;
      } else if (baseEl) {
        const textRect = textEl.getBoundingClientRect();
        const baseRect = baseEl.getBoundingClientRect();
        if (baseRect.bottom && textRect.top) {
          bOffset = Math.round(baseRect.bottom - textRect.top);
        }
      }

      if (!bOffset && measuredH > 0) {
        bOffset = Math.round(measuredH * 0.76);
      }

      if (measuredW > 0 && measuredH > 0) {
        setDimensions({
          width: measuredW,
          height: measuredH,
          baselineOffset: bOffset,
        });
      }

      setFont(
        `${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`
      );
    };

    updateDimensions();

    const resizeObserver = new ResizeObserver(updateDimensions);
    resizeObserver.observe(textEl);

    if (document.fonts) {
      document.fonts.ready.then(updateDimensions);
    }

    return () => resizeObserver.disconnect();
  }, [text, className]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      resolvedColors.length === 0 ||
      dimensions.width === 0 ||
      dimensions.height === 0 ||
      !font
    )
      return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const { width, height, baselineOffset } = dimensions;
    const totalW = width + paddingX * 2;
    const totalH = height + paddingY * 2;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = totalW * dpr;
    canvas.height = totalH * dpr;

    ctx.font = font;

    // Use measured baseline marker with vertical buffer padding
    const baselineY = (baselineOffset || Math.round(height * 0.76)) + paddingY;
    const numLines = Math.floor(totalH / lineGap) + 16;
    startTimeRef.current = performance.now();

    const animate = (currentTime) => {
      const elapsed = (currentTime - startTimeRef.current) / 1000;
      const phase = (elapsed / animationDuration) * Math.PI * 2;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, totalW, totalH);

      // 1. Draw solid text shape with exact baseline alignment
      ctx.globalCompositeOperation = "source-over";
      ctx.font = font;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      ctx.fillStyle = "#000";
      ctx.fillText(text, paddingX, baselineY);

      // 2. Fill text with background color
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, totalW, totalH);

      // 3. Draw animated wavy lines inside the text boundary
      ctx.globalCompositeOperation = "source-atop";
      for (let i = 0; i < numLines; i++) {
        const y = i * lineGap;

        const curve1 = Math.sin(phase) * curveIntensity;
        const curve2 = Math.sin(phase + 0.5) * curveIntensity * 0.6;

        const colorIndex = i % resolvedColors.length;
        ctx.strokeStyle = resolvedColors[colorIndex];
        ctx.lineWidth = lineWidth;

        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(
          totalW * 0.33,
          y + curve1,
          totalW * 0.66,
          y + curve2,
          totalW,
          y
        );
        ctx.stroke();
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    // Paint immediately on mount/update so phrase transitions never flash empty
    animate(startTimeRef.current);

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [
    text,
    font,
    bgColor,
    resolvedColors,
    animationDuration,
    lineWidth,
    lineGap,
    curveIntensity,
    dimensions,
    paddingX,
    paddingY,
  ]);

  return (
    <span
      className={cn(
        "relative inline-block align-baseline",
        overlay && "absolute inset-0",
        className
      )}
    >
      <span
        ref={bgRef}
        className={cn(
          "pointer-events-none absolute h-0 w-0 opacity-0",
          backgroundClassName
        )}
        aria-hidden="true"
      />
      {/* DOM measurement span (stays visible in fallback blue only until canvas finishes measuring) */}
      <span
        ref={textRef}
        className={cn(
          "inline-block select-none relative",
          dimensions.width > 0 ? "invisible" : "text-blue-600"
        )}
        aria-hidden="true"
        style={{ whiteSpace: "nowrap" }}
      >
        {text}
        {/* Baseline alignment detector */}
        <span
          ref={baselineRef}
          style={{
            display: "inline-block",
            width: 0,
            height: 0,
            verticalAlign: "baseline",
          }}
        />
      </span>
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute"
        style={{
          top: `-${paddingY}px`,
          left: `-${paddingX}px`,
          width: dimensions.width ? `${dimensions.width + paddingX * 2}px` : "auto",
          height: dimensions.height ? `${dimensions.height + paddingY * 2}px` : "auto",
        }}
        aria-label={text}
        role="img"
      />
    </span>
  );
}

export function CanvasTextDemo() {
  return (
    <div className="flex min-h-80 items-center justify-center p-8">
      <h2
        className={cn(
          "group relative mx-auto mt-4 max-w-2xl text-left text-4xl leading-20 font-bold tracking-tight text-balance text-neutral-600 sm:text-5xl md:text-6xl xl:text-7xl dark:text-neutral-700"
        )}
      >
        Ship landing pages at{" "}
        <CanvasText
          text="Lightning Speed"
          backgroundClassName="bg-blue-600 dark:bg-blue-700"
          colors={[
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
          ]}
          lineGap={4}
          animationDuration={20}
        />
      </h2>
    </div>
  );
}