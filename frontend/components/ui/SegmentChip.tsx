import { SEGMENTS } from "@/lib/segments";
import type { Quadrant } from "@/lib/types";
import { cn } from "@/lib/cn";

/** Dark chip with the segment's light text (tables, info cards). */
export function SegmentChip({ quadrant, className }: { quadrant: Quadrant; className?: string }) {
  const s = SEGMENTS[quadrant];
  return (
    <span
      className={cn("inline-block whitespace-nowrap rounded-pill px-3 py-1 text-xs font-bold", className)}
      style={{ background: s.chipBg, color: s.chipFg }}
    >
      {s.label}
    </span>
  );
}

export function LegendSwatch({ color, bordered }: { color: string; bordered?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn("h-3 w-3 flex-none rounded", bordered && "border border-border-strong")}
      style={{ background: color }}
    />
  );
}
