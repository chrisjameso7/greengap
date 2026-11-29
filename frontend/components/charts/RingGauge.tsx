import type { ReactNode } from "react";
import { colors } from "@/lib/tokens";

/**
 * Conic-gradient ring with an inner disc masking the centre.
 * `value` is 0–1. `inner` is the diameter of the mask; `bg` must match the card behind it.
 */
export function RingGauge({
  value,
  color,
  size = 84,
  inner = 62,
  bg = colors.surface.DEFAULT,
  track = colors.track.DEFAULT,
  glow,
  label,
  children,
}: {
  value: number;
  color: string;
  size?: number;
  inner?: number;
  bg?: string;
  track?: string;
  glow?: string;
  /** Accessible description, e.g. "Access score 38 of 100". */
  label: string;
  children: ReactNode;
}) {
  const pct = Math.max(0, Math.min(100, value * 100));
  return (
    <div
      role="img"
      aria-label={label}
      className="flex flex-none items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${color} 0 ${pct}%, ${track} ${pct}% 100%)`,
        boxShadow: glow ? `0 0 60px ${glow}` : undefined,
        transition: "background 0.3s ease",
      }}
    >
      <div
        className="flex flex-col items-center justify-center rounded-full"
        style={{ width: inner, height: inner, background: bg }}
        aria-hidden="true"
      >
        {children}
      </div>
    </div>
  );
}
