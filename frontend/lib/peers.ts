import type { Country } from "./types";

/**
 * Comparison countries when the API sends none: Leaders in the same region first
 * (best access first), then same-region countries with the most similar gap, then
 * the closest gaps anywhere.
 */
export function derivePeers(c: Country, all: Country[], count = 2): Country[] {
  const others = all.filter((o) => o.iso3 !== c.iso3);
  const sameRegion = others.filter((o) => o.region === c.region);
  const gap = (o: Country) => o.green_score - o.access_score;
  const near = (pool: Country[]) => [...pool].sort((a, b) => Math.abs(gap(a) - gap(c)) - Math.abs(gap(b) - gap(c)));
  const leaders = sameRegion.filter((o) => o.quadrant === "leaders").sort((a, b) => b.access_score - a.access_score);
  const picked: Country[] = [];
  for (const o of [...leaders, ...near(sameRegion), ...near(others)]) {
    if (picked.length >= count) break;
    if (!picked.includes(o)) picked.push(o);
  }
  return picked;
}
