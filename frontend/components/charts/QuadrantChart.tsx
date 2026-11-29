import Link from "next/link";
import { SEGMENTS } from "@/lib/segments";
import { colors } from "@/lib/tokens";
import type { Country } from "@/lib/types";

const BLOCKS = [
  { label: "GREEN GAP", bg: colors.quad.gap, fg: colors.amber.light, radius: "22px 6px 6px 6px", align: "" },
  { label: "LEADERS", bg: colors.quad.leaders, fg: colors.mint.DEFAULT, radius: "6px 22px 6px 6px", align: "text-right" },
  { label: "LAGGING", bg: colors.quad.lagging, fg: colors.fg.muted, radius: "6px 6px 6px 22px", align: "flex items-end" },
  { label: "ACCESS-LED", bg: colors.quad.access, fg: colors.chip.access.fg, radius: "6px 6px 22px 6px", align: "flex items-end justify-end" },
];

/**
 * Access (x) vs green readiness (y). The four blocks meet at `split` (50/50 in the design,
 * the dataset medians with the live API), so bubbles always sit in their segment's block.
 * Bubble area ∝ unbanked adults.
 */
export function QuadrantChart({ list, split = { access: 50, green: 50 } }: { list: Country[]; split?: { access: number; green: number } }) {
  return (
    <div className="flex gap-2.5">
      <div className="rotate-180 text-center text-xs text-fg-muted [writing-mode:vertical-rl]" aria-hidden="true">
        Green readiness →
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-[320px] sm:h-[400px]">
          <div
            className="absolute inset-0 grid gap-1.5"
            aria-hidden="true"
            style={{
              gridTemplateColumns: `${split.access}fr ${100 - split.access}fr`,
              gridTemplateRows: `${100 - split.green}fr ${split.green}fr`,
            }}
          >
            {BLOCKS.map((b) => (
              <div
                key={b.label}
                className={`px-4 py-3.5 text-xs font-bold tracking-[0.06em] ${b.align}`}
                style={{ background: b.bg, color: b.fg, borderRadius: b.radius }}
              >
                {b.label}
              </div>
            ))}
          </div>
          <ul className="m-0 list-none p-0">
            {list.map((c) => {
              const seg = SEGMENTS[c.quadrant];
              const size = Math.round(12 + Math.sqrt(c.unbanked_adults / 1e6) * 2);
              return (
                <li key={c.iso3}>
                  <Link
                    href={`/countries/${c.iso3}`}
                    aria-label={`${c.name}: access ${Math.round(c.access_score)}, green readiness ${Math.round(c.green_score)}, ${seg.label}`}
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-[3px] rounded-pill text-fg transition-transform hover:z-10 hover:scale-110"
                    style={{ left: `${c.access_score}%`, top: `${100 - c.green_score}%` }}
                  >
                    <span
                      className="rounded-full"
                      style={{
                        width: size,
                        height: size,
                        background: seg.color,
                        boxShadow: `0 0 0 3px ${colors.surface.DEFAULT}, 0 0 18px ${seg.color}66`,
                      }}
                    />
                    <span className="text-[10px] font-semibold tracking-[0.04em]">{c.iso3}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="num mt-2 flex justify-between text-[11px] text-fg-muted" aria-hidden="true">
          <span>0</span>
          <span>Access to formal finance →</span>
          <span>100</span>
        </div>
      </div>
    </div>
  );
}
