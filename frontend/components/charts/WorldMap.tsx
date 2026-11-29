"use client";

import { memo } from "react";
import type { Box, World } from "@/lib/world";
import { fitBox } from "@/lib/world";

/**
 * Inline SVG world map, one <path> per country. Zooms to `box` with a CSS transform
 * on the <g> (0.7s ease) and keeps borders thin by scaling stroke-width as 0.6 / scale.
 */
export const WorldMap = memo(function WorldMap({
  world,
  fills,
  defaultFill,
  box,
  label,
  onHover,
  onSelect,
  isInteractive,
}: {
  world: World;
  /** ISO3 → fill colour. Countries not listed get `defaultFill`. */
  fills: Record<string, string>;
  defaultFill: string;
  box: Box;
  label: string;
  onHover?: (iso3: string) => void;
  onSelect?: (iso3: string) => void;
  /** Whether a country responds to hover/click (e.g. only scored countries). */
  isInteractive?: (iso3: string) => boolean;
}) {
  const { transform, s } = fitBox(box);
  return (
    <svg viewBox={`0 0 ${world.w} ${world.h}`} role="img" aria-label={label} className="block h-auto w-full">
      <g
        style={{
          transform,
          transformOrigin: "0 0",
          transition: "transform 0.7s cubic-bezier(.2,.8,.2,1), stroke-width 0.7s cubic-bezier(.2,.8,.2,1)",
          stroke: "#08120F",
          strokeWidth: `${(0.6 / s).toFixed(2)}px`,
          strokeLinejoin: "round",
        }}
      >
        {world.c.map((f, idx) => {
          const active = isInteractive ? isInteractive(f.i) : false;
          return (
            <path
              key={`${f.i}-${idx}`}
              d={f.d}
              fill={fills[f.i] ?? defaultFill}
              className={active ? "cursor-pointer transition-[fill,opacity] duration-300 hover:opacity-80" : "transition-[fill] duration-300"}
              onMouseEnter={active && onHover ? () => onHover(f.i) : undefined}
              onClick={active && onSelect ? () => onSelect(f.i) : undefined}
            >
              <title>{f.n}</title>
            </path>
          );
        })}
      </g>
    </svg>
  );
});
