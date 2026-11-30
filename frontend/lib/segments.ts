import { colors } from "./tokens";
import type { Quadrant } from "./types";

export const QUADRANTS: Quadrant[] = ["green_gap", "leaders", "access_led", "lagging"];

export interface SegmentStyle {
  label: string;
  /** Fill on maps, bubbles, bars. */
  color: string;
  /** Muted fill for neighbours on the country locator map. */
  dim: string;
  chipBg: string;
  chipFg: string;
}

export const SEGMENTS: Record<Quadrant, SegmentStyle> = {
  green_gap: { label: "Green Gap", color: colors.amber.DEFAULT, dim: "#B07A2A", chipBg: colors.chip.gap.bg, chipFg: colors.chip.gap.fg },
  leaders: { label: "Leaders", color: colors.green, dim: "#1A6E4C", chipBg: colors.chip.leaders.bg, chipFg: colors.chip.leaders.fg },
  access_led: { label: "Access-led", color: colors.blue, dim: "#506A93", chipBg: colors.chip.access.bg, chipFg: colors.chip.access.fg },
  lagging: { label: "Lagging", color: colors.grey, dim: "#3A4A44", chipBg: colors.chip.lagging.bg, chipFg: colors.chip.lagging.fg },
};

/** Quadrant from the two scores, split at 50 (fallback when the API omits it). */
export function computeQuadrant(access: number, green: number): Quadrant {
  if (green >= 50) return access < 50 ? "green_gap" : "leaders";
  return access < 50 ? "lagging" : "access_led";
}

export function isQuadrant(v: unknown): v is Quadrant {
  return typeof v === "string" && (QUADRANTS as string[]).includes(v);
}

/* ---------- Regions (Overview zoom) ---------- */

export type RegionKey = "all" | "ssa" | "south_asia" | "latam" | "mena";

export interface RegionDef {
  key: RegionKey;
  label: string;
  /** Long name, used in "Segment mix · …" and the table title. */
  name: string;
  /** Zoom box [x, y, w, h] in world-map units. */
  box: [number, number, number, number];
}

export const REGIONS: RegionDef[] = [
  { key: "all", label: "All", name: "all regions", box: [0, 0, 960, 470] },
  { key: "ssa", label: "Africa (SSA)", name: "Sub-Saharan Africa", box: [425, 180, 200, 205] },
  { key: "south_asia", label: "South Asia", name: "South Asia", box: [610, 135, 150, 130] },
  { key: "latam", label: "Latin America", name: "Latin America", box: [170, 160, 226, 292] },
  { key: "mena", label: "MENA", name: "MENA", box: [425, 135, 230, 110] },
];

/** Map a region string from the API to one of the zoomable regions (tolerates WB naming variants). */
export function regionKeyOf(region: string): RegionKey | null {
  const r = region.toLowerCase();
  if (r.includes("sub-saharan") || r === "ssa") return "ssa";
  if (r.includes("south asia")) return "south_asia";
  if (r.includes("latin america")) return "latam";
  if (r.includes("middle east") || r.includes("mena") || r.includes("north africa")) return "mena";
  return null;
}

export function inRegion(region: string, key: RegionKey): boolean {
  return key === "all" || regionKeyOf(region) === key;
}
