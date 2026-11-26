import React, { useState } from "react";

/**
 * Interactive SVG vertical column chart with hover tooltips & optional secondary metric.
 */
export const InteractiveBarChart = ({
  data = [],
  valueKey = "value",
  labelKey = "label",
  secondaryLabel = "",
  height = 210,
  isLight = false,
  formatValue = (v) => String(v),
  emptyMessage = "No telemetry records available yet."
}) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-[190px] flex items-center justify-center text-xs font-mono text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  const maxVal = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));
  const totalVal = data.reduce((sum, d) => sum + (Number(d[valueKey]) || 0), 0);
  const svgWidth = 560;
  const padLeft = 34;
  const padRight = 16;
  const padTop = 24;
  const padBottom = 38;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const stepW = plotW / data.length;
  const barW = Math.min(54, Math.max(20, stepW * 0.56));

  const activeItem = hoveredIdx !== null ? data[hoveredIdx] : null;
  const gridStroke = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.06)";
  const tickColor = isLight ? "#64748b" : "#94a3b8";

  return (
    <div className="relative w-full select-none">
      {/* Live Hover Header Strip */}
      <div className="flex items-center justify-between min-h-[28px] mb-2 px-1">
        {activeItem ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: activeItem.hex || "#38bdf8" }}
            />
            <span className={`font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
              {activeItem.fullLabel || activeItem[labelKey]}
            </span>
            <span className="font-mono text-blue-400 font-bold">
              {formatValue(activeItem[valueKey])}
            </span>
            {totalVal > 0 && (
              <span className="text-[11px] font-mono text-slate-400">
                ({Math.round(((Number(activeItem[valueKey]) || 0) / totalVal) * 100)}%)
              </span>
            )}
            {activeItem.meta && (
              <span className="text-[11px] font-mono text-amber-400">
                • {activeItem.meta}
              </span>
            )}
          </div>
        ) : (
          <span className="text-[11px] font-mono text-slate-400">
            Hover any bar to inspect cohort telemetry{secondaryLabel ? ` • ${secondaryLabel}` : ""}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Interactive bar distribution chart"
      >
        <defs>
          {data.map((d, idx) => {
            const topColor = d.hex || "#38bdf8";
            const bottomColor = d.hexEnd || "#2563eb";
            return (
              <linearGradient key={idx} id={`barGrad-${idx}-${d[labelKey]}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={topColor} stopOpacity="0.95" />
                <stop offset="100%" stopColor={bottomColor} stopOpacity="0.65" />
              </linearGradient>
            );
          })}
        </defs>

        {/* Horizontal gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = padTop + plotH * (1 - t);
          const tickVal = Math.round(maxVal * t);
          return (
            <g key={i}>
              <line x1={padLeft} y1={y} x2={svgWidth - padRight} y2={y} stroke={gridStroke} strokeDasharray="3 4" />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fontFamily="monospace"
                fill={tickColor}
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {/* Interactive Columns */}
        {data.map((d, idx) => {
          const val = Number(d[valueKey]) || 0;
          const barH = Math.max(val > 0 ? 6 : 2, (val / maxVal) * plotH);
          const x = padLeft + idx * stepW + (stepW - barW) / 2;
          const y = padTop + plotH - barH;
          const isHovered = hoveredIdx === idx;
          const dimmed = hoveredIdx !== null && !isHovered;
          const shortLabel = String(d[labelKey] || "").length > 13
            ? `${String(d[labelKey]).slice(0, 12)}…`
            : String(d[labelKey] || "");

          return (
            <g
              key={d[labelKey] || idx}
              className="cursor-pointer transition-opacity duration-200"
              style={{ opacity: dimmed ? 0.42 : 1 }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Invisible wide hit box */}
              <rect
                x={padLeft + idx * stepW}
                y={padTop}
                width={stepW}
                height={plotH + padBottom}
                fill="transparent"
              />
              {/* Hover column backdrop */}
              {isHovered && (
                <rect
                  x={x - 6}
                  y={padTop - 4}
                  width={barW + 12}
                  height={plotH + 8}
                  rx="10"
                  fill={isLight ? "rgba(37,99,235,0.06)" : "rgba(255,255,255,0.04)"}
                />
              )}
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="8"
                fill={d.hex ? `url(#barGrad-${idx}-${d[labelKey]})` : "#38bdf8"}
                stroke={isHovered ? (isLight ? "#1d4ed8" : "#ffffff") : "transparent"}
                strokeWidth={isHovered ? 1.25 : 0}
              />
              {/* Value badge above bar */}
              <text
                x={x + barW / 2}
                y={Math.max(12, y - 6)}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="monospace"
                fill={isHovered ? (isLight ? "#0f172a" : "#ffffff") : tickColor}
              >
                {formatValue(val)}
              </text>
              {/* X-axis label */}
              <text
                x={x + barW / 2}
                y={height - 12}
                textAnchor="middle"
                fontSize="10"
                fontFamily="monospace"
                fill={isHovered ? (isLight ? "#0f172a" : "#f8fafc") : tickColor}
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * Interactive SVG Area + Line Trend Chart (Attendance Over Time / Subject Series).
 */
export const InteractiveAreaTrendChart = ({
  data = [],
  height = 210,
  isLight = false,
  accentColor = "#10b981"
}) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-[190px] flex items-center justify-center text-xs font-mono text-slate-400">
        No attendance timeline data recorded yet.
      </div>
    );
  }

  const svgWidth = 560;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 24;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = data.map((d, i) => {
    const rate = Math.max(0, Math.min(100, Number(d.rate) || 0));
    const x = data.length === 1 ? padLeft + plotW / 2 : padLeft + (i / (data.length - 1)) * plotW;
    const y = padTop + ((100 - rate) / 100) * plotH;
    return { ...d, rate, x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];
  const gridStroke = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.06)";
  const tickColor = isLight ? "#64748b" : "#94a3b8";

  return (
    <div className="relative w-full select-none">
      {/* Live Hover Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[28px] mb-2 px-1 text-xs">
        {activePoint && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className={`font-mono font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
              {activePoint.label}
            </span>
            <span className="font-mono font-bold text-emerald-400">
              {Math.round(activePoint.rate)}% Attendance
            </span>
            {activePoint.detail && (
              <span className="text-[11px] font-mono text-slate-400">
                • {activePoint.detail}
              </span>
            )}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Attendance trend line chart"
      >
        <defs>
          <linearGradient id="attendanceAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.38" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal % Gridlines */}
        {[0, 25, 50, 75, 100].map((val) => {
          const y = padTop + ((100 - val) / 100) * plotH;
          return (
            <g key={val}>
              <line
                x1={padLeft}
                y1={y}
                x2={svgWidth - padRight}
                y2={y}
                stroke={val === 75 ? "rgba(244, 63, 94, 0.35)" : gridStroke}
                strokeDasharray={val === 75 ? "4 3" : "3 4"}
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="9.5"
                fontFamily="monospace"
                fill={val === 75 ? "#fb7185" : tickColor}
              >
                {val}%
              </text>
            </g>
          );
        })}

        {/* Area & Line */}
        {points.length > 1 && <path d={areaPath} fill="url(#attendanceAreaGrad)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {/* Interactive Nodes */}
        {points.map((p, idx) => {
          const isHovered = hoveredIdx === idx;
          const colW = points.length > 1 ? plotW / (points.length - 1) : plotW;
          return (
            <g
              key={p.label + idx}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <rect
                x={p.x - colW / 2}
                y={padTop}
                width={colW}
                height={plotH + padBottom}
                fill="transparent"
              />
              {isHovered && (
                <line
                  x1={p.x}
                  y1={padTop}
                  x2={p.x}
                  y2={padTop + plotH}
                  stroke={isLight ? "rgba(15,23,42,0.2)" : "rgba(255,255,255,0.22)"}
                  strokeDasharray="3 3"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 6 : 4}
                fill={accentColor}
                stroke={isLight ? "#ffffff" : "#020612"}
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={height - 10}
                textAnchor="middle"
                fontSize="9.5"
                fontFamily="monospace"
                fill={isHovered ? (isLight ? "#0f172a" : "#ffffff") : tickColor}
              >
                {p.shortLabel || p.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * Interactive Monthly Tuition Collection vs Outstanding Chart.
 */
export const InteractiveTuitionChart = ({
  data = [],
  height = 200,
  isLight = false
}) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-[170px] flex items-center justify-center text-xs font-mono text-slate-400">
        No monthly billing records available.
      </div>
    );
  }

  const maxBilled = Math.max(1, ...data.map((d) => Number(d.billed || (d.collected + d.outstanding)) || 0));
  const svgWidth = 560;
  const padLeft = 48;
  const padRight = 16;
  const padTop = 22;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const stepW = plotW / data.length;
  const barW = Math.min(48, Math.max(18, stepW * 0.5));

  const active = hoveredIdx !== null ? data[hoveredIdx] : null;
  const gridStroke = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.06)";
  const tickColor = isLight ? "#64748b" : "#94a3b8";

  return (
    <div className="relative w-full select-none">
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[26px] mb-2 px-1 text-xs">
        {active ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className={`font-mono font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
              {active.month}
            </span>
            <span className="font-mono text-emerald-400 font-bold">
              Collected: ${Number(active.collected || 0).toLocaleString()}
            </span>
            <span className="font-mono text-amber-400 font-bold">
              Outstanding: ${Number(active.outstanding || 0).toLocaleString()}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Collected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Outstanding
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Monthly tuition collection chart"
      >
        {[0, 0.5, 1].map((t, i) => {
          const y = padTop + plotH * (1 - t);
          const amt = Math.round(maxBilled * t);
          return (
            <g key={i}>
              <line x1={padLeft} y1={y} x2={svgWidth - padRight} y2={y} stroke={gridStroke} strokeDasharray="3 4" />
              <text x={padLeft - 6} y={y + 3} textAnchor="end" fontSize="9.5" fontFamily="monospace" fill={tickColor}>
                ${amt >= 1000 ? `${(amt / 1000).toFixed(1)}k` : amt}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const collected = Number(d.collected || 0);
          const outstanding = Number(d.outstanding || 0);
          const total = collected + outstanding;
          const totalH = Math.max(total > 0 ? 6 : 2, (total / maxBilled) * plotH);
          const colH = total > 0 ? (collected / total) * totalH : 0;
          const outH = total > 0 ? totalH - colH : 0;
          const x = padLeft + idx * stepW + (stepW - barW) / 2;
          const yOut = padTop + plotH - totalH;
          const yCol = yOut + outH;
          const isHovered = hoveredIdx === idx;

          return (
            <g
              key={d.month || idx}
              className="cursor-pointer transition-opacity duration-200"
              style={{ opacity: hoveredIdx !== null && !isHovered ? 0.45 : 1 }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <rect x={padLeft + idx * stepW} y={padTop} width={stepW} height={plotH + padBottom} fill="transparent" />
              {outH > 0 && (
                <rect x={x} y={yOut} width={barW} height={outH} rx="5" fill="#f59e0b" fillOpacity="0.82" />
              )}
              {colH > 0 && (
                <rect x={x} y={yCol} width={barW} height={colH} rx="5" fill="#10b981" fillOpacity="0.92" />
              )}
              <text
                x={x + barW / 2}
                y={height - 10}
                textAnchor="middle"
                fontSize="10"
                fontFamily="monospace"
                fill={isHovered ? (isLight ? "#0f172a" : "#ffffff") : tickColor}
              >
                {d.month}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

