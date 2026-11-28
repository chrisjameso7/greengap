import { fmtPts } from "@/lib/format";
import { colors } from "@/lib/tokens";

export interface DivergingItem {
  label: string;
  /** Effect on the 0–1 scale (0.12 = +12 pts). */
  effect: number;
}

/**
 * Diverging bar chart around a dashed zero line. Positive bars are blue and round on
 * the right; negative bars are amber and round on the left. As in the design, a bar of `maxPts`
 * would span the full track (width% = |pts| / maxPts × 100), capped at the half.
 */
export function DivergingBars({
  items,
  maxPts,
  labelWidth = 140,
  barHeight = 16,
  rowPad = 6,
}: {
  items: DivergingItem[];
  maxPts: number;
  labelWidth?: number;
  barHeight?: number;
  rowPad?: number;
}) {
  return (
    <ul className="m-0 list-none p-0">
      {items.map((d) => {
        const v = d.effect * 100;
        const w = Math.min(50, (Math.abs(v) / maxPts) * 100); // same scale as the design: maxPts = full width
        const pos = v > 0;
        return (
          <li
            key={d.label}
            className="grid items-center gap-2.5 sm:gap-3"
            style={{ gridTemplateColumns: `minmax(0, min(${labelWidth}px, 34%)) 1fr 44px`, padding: `${rowPad}px 0` }}
          >
            <span className="text-[13px] text-fg-bright">{d.label}</span>
            <div className="relative" style={{ height: barHeight }} aria-hidden="true">
              <div className="absolute -bottom-1 -top-1 left-1/2 border-l border-dashed border-border-dash" />
              <div
                className="absolute top-0 transition-all duration-300"
                style={{
                  height: barHeight,
                  left: pos ? "50%" : `${50 - w}%`,
                  width: `${w}%`,
                  background: pos ? colors.blue : colors.amber.DEFAULT,
                  borderRadius: pos ? "0 999px 999px 0" : "999px 0 0 999px",
                }}
              />
            </div>
            <span className="num text-right font-bold" style={{ color: pos ? colors.chip.access.fg : colors.amber.light }}>
              <span className="sr-only">{pos ? "raises by" : "lowers by"} </span>
              {fmtPts(d.effect)}
              <span className="sr-only"> points</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
