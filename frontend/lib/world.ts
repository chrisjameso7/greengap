/** World map geometry: { w: 960, h: 470, c: [{ i: ISO3, n: name, d: SVG path }] }, pre-projected. */
export interface WorldShape {
  i: string;
  n: string;
  d: string;
}
export interface World {
  w: number;
  h: number;
  c: WorldShape[];
}

export const MAP_W = 960;
export const MAP_H = 470;

export type Box = [x: number, y: number, w: number, h: number];

/** Bounding box of a path made of absolute M/L/Z commands (all world.json uses). */
export function pathBBox(d: string): Box {
  const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (let k = 0; k + 1 < nums.length; k += 2) {
    const x = nums[k]!;
    const y = nums[k + 1]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (!Number.isFinite(minX)) return [0, 0, MAP_W, MAP_H];
  return [minX, minY, maxX - minX, maxY - minY];
}

/** CSS transform values that fit `box` into the 960×470 viewport, centred, at `fill` of the space. */
export function fitBox([bx, by, bw, bh]: Box, fill = 0.92) {
  const s = Math.min(MAP_W / bw, MAP_H / bh) * fill;
  const tx = (MAP_W - bw * s) / 2 - bx * s;
  const ty = (MAP_H - bh * s) / 2 - by * s;
  return { s, tx, ty, transform: `translate(${tx}px, ${ty}px) scale(${s})` };
}

export function boxesIntersect(a: Box, b: Box): boolean {
  return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
}
