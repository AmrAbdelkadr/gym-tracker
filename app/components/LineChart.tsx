"use client";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { niceTicks } from "../lib/chart";

type Point = { date: string; value: number };

type Props = {
  points: Point[]; // oldest first
  unit: string; // "kg" or "reps"
  label: string; // what the chart shows, for screen readers
};

// Drawing area in SVG units; the SVG scales to its container's width
const W = 320;
const H = 180;
const M = { top: 12, right: 14, bottom: 24, left: 34 };

// Colors: one series, so one hue (validated for the dark card surface)
const LINE = "#338ced";
const SURFACE = "#171717"; // Tailwind neutral-900, the card background
const GRID = "#262626"; // neutral-800: recessive
const AXIS_TEXT = "#a3a3a3"; // neutral-400

const time = (date: string) => new Date(`${date}T00:00`).getTime();
const shortDate = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

// Single-series line chart over time, with a crosshair + tooltip on hover/focus.
export default function LineChart({ points, unit, label }: Props) {
  const [active, setActive] = useState<number | null>(null);

  const ticks = niceTicks(
    Math.min(...points.map((p) => p.value)),
    Math.max(...points.map((p) => p.value)),
  );
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const t0 = time(points[0].date);
  const t1 = time(points[points.length - 1].date);

  // Dates are placed by real time, so a long break shows as a long gap
  const x = (date: string) =>
    t1 === t0 ? (M.left + W - M.right) / 2 : M.left + ((time(date) - t0) / (t1 - t0)) * (W - M.left - M.right);
  const y = (value: number) => M.top + (1 - (value - yMin) / (yMax - yMin)) * (H - M.top - M.bottom);

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.date)},${y(p.value)}`).join(" ");

  // The crosshair snaps to the nearest date, so you never have to hit the 2px line
  function handlePointer(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    points.forEach((p, i) => {
      if (Math.abs(x(p.date) - px) < Math.abs(x(points[nearest].date) - px)) nearest = i;
    });
    setActive(nearest);
  }

  function handleKey(e: KeyboardEvent<SVGSVGElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = e.key === "ArrowLeft" ? -1 : 1;
    setActive((i) => Math.min(points.length - 1, Math.max(0, (i ?? points.length - 1) + step)));
  }

  const point = active === null ? null : points[active];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 rounded"
        role="img"
        aria-label={`${label}. Use left and right arrow keys to read each session.`}
        tabIndex={0}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive(points.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={handleKey}
      >
        {/* Grid + y-axis labels */}
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={M.left} x2={W - M.right} y1={y(tick)} y2={y(tick)} stroke={GRID} strokeWidth={1} />
            <text x={M.left - 6} y={y(tick)} dy="0.32em" textAnchor="end" fontSize={10} fill={AXIS_TEXT}>
              {tick}
            </text>
          </g>
        ))}

        {/* x-axis: first and last date only, so labels never collide */}
        <text x={x(points[0].date)} y={H - 6} textAnchor={points.length === 1 ? "middle" : "start"} fontSize={10} fill={AXIS_TEXT}>
          {shortDate(points[0].date)}
        </text>
        {points.length > 1 && (
          <text x={x(points[points.length - 1].date)} y={H - 6} textAnchor="end" fontSize={10} fill={AXIS_TEXT}>
            {shortDate(points[points.length - 1].date)}
          </text>
        )}

        {/* Crosshair */}
        {point && (
          <line
            x1={x(point.date)}
            x2={x(point.date)}
            y1={M.top}
            y2={H - M.bottom}
            stroke={AXIS_TEXT}
            strokeWidth={1}
            strokeDasharray="2 3"
          />
        )}

        {/* Line and markers (2px surface ring keeps dots readable over the line) */}
        <path d={path} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle
            key={p.date}
            cx={x(p.date)}
            cy={y(p.value)}
            r={i === active ? 5.5 : 4}
            fill={LINE}
            stroke={SURFACE}
            strokeWidth={2}
          />
        ))}
      </svg>

      {/* Tooltip: value first (strong), date second */}
      {point && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1 text-center shadow"
          style={{ left: `${(Math.min(Math.max(x(point.date), 50), W - 50) / W) * 100}%` }}
          aria-live="polite"
        >
          <div className="font-semibold">
            {point.value} {unit}
          </div>
          <div className="text-xs text-neutral-400">{shortDate(point.date)}</div>
        </div>
      )}
    </div>
  );
}
