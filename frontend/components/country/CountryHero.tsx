"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo } from "react";
import { LegendSwatch } from "@/components/ui/SegmentChip";
import { Skeleton } from "@/components/ui/states";
import { ordinal } from "@/lib/format";
import { SEGMENTS } from "@/lib/segments";
import { colors } from "@/lib/tokens";
import type { Country, CountryDetail } from "@/lib/types";
import { boxesIntersect, pathBBox, type Box, type World } from "@/lib/world";

export interface Ranks {
  access: number;
  green: number;
  gap: number;
  total: number;
}

export function computeRanks(c: Country, all: Country[]): Ranks {
  const rank = (key: (x: Country) => number) => 1 + all.filter((o) => key(o) > key(c)).length;
  return {
    access: rank((x) => x.access_score),
    green: rank((x) => x.green_score),
    gap: rank((x) => x.green_score - x.access_score),
    total: all.length,
  };
}

function narrative(c: Country, r: Ranks): string {
  const a = ordinal(r.access);
  const g = ordinal(r.green);
  switch (c.quadrant) {
    case "green_gap":
      return `Firms here rank ${g} for green readiness but ${a} for access to finance — ${
        r.gap === 1 ? "the widest gap in the sample" : `the ${ordinal(r.gap)}-widest gap in the sample`
      }.`;
    case "leaders":
      return `Ranks ${a} for access to finance and ${g} for green readiness — ahead on both.`;
    case "access_led":
      return `Ranks ${a} for access to finance but ${g} for green readiness — finance is ahead of green practice.`;
    case "lagging":
      return `Ranks ${a} for access to finance and ${g} for green readiness — behind on both.`;
  }
}

const UNSCORED_LOCAL = "#1A2B25";

/** Zoomed locator map: the country in its segment colour, peers in theirs, other scored countries muted. */
function LocatorMap({ world, country, all }: { world: World; country: CountryDetail; all: Country[] }) {
  const view = useMemo(() => {
    const shape = world.c.find((s) => s.i === country.iso3);
    const [bx, by, bw, bh] = shape ? pathBBox(shape.d) : ([0, 0, 960, 470] as Box);
    const s = Math.min(7.5, Math.max(1.2, Math.min(960 / (bw * 4), 470 / (bh * 2.1))));
    const cx = bx + bw / 2;
    const cy = by + bh / 2;
    const windowBox: Box = [cx - 480 / s, cy - 235 / s, 960 / s, 470 / s];
    return { s, tx: 480 - cx * s, ty: 235 - cy * s, windowBox };
  }, [world, country.iso3]);

  const peerIsos = new Set(country.peers.map((p) => p.iso3));
  const byIso = new Map(all.map((c) => [c.iso3, c]));
  const fillOf = (iso: string) => {
    if (iso === country.iso3) return SEGMENTS[country.quadrant].color;
    const c = byIso.get(iso);
    if (!c) return UNSCORED_LOCAL;
    return peerIsos.has(iso) ? SEGMENTS[c.quadrant].color : SEGMENTS[c.quadrant].dim;
  };

  const legend = [
    { name: country.name, color: SEGMENTS[country.quadrant].color },
    ...country.peers
      .filter((p) => {
        const shape = world.c.find((s) => s.i === p.iso3);
        return shape && boxesIntersect(pathBBox(shape.d), view.windowBox);
      })
      .map((p) => ({ name: `${p.name} (${SEGMENTS[p.quadrant].label})`, color: SEGMENTS[p.quadrant].color })),
  ];

  return (
    <>
      <svg
        viewBox="0 0 960 470"
        role="img"
        aria-label={`Map of the area around ${country.name}, with ${country.name} highlighted`}
        className="absolute inset-0 block h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <g
          style={{
            transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.s})`,
            transformOrigin: "0 0",
            stroke: "#08120F",
            strokeWidth: `${(0.9 / view.s).toFixed(3)}px`,
            strokeLinejoin: "round",
          }}
        >
          {world.c.map((f, idx) => (
            <path key={`${f.i}-${idx}`} d={f.d} fill={fillOf(f.i)}>
              <title>{f.n}</title>
            </path>
          ))}
        </g>
      </svg>
      <div className="absolute bottom-[18px] right-[18px] flex flex-col gap-1.5 rounded-[18px] border border-border-strong bg-surface-raised px-4 py-3.5 text-xs text-fg-soft shadow-float">
        {legend.map((l) => (
          <div key={l.name} className="flex items-center gap-2">
            <LegendSwatch color={l.color} />
            {l.name}
          </div>
        ))}
      </div>
    </>
  );
}

export function CountryHero({
  detail,
  countries,
  world,
  failed = false,
}: {
  detail: CountryDetail;
  countries: Country[] | undefined;
  world: World | undefined;
  /** The country list or the map failed to load: stop showing placeholders. */
  failed?: boolean;
}) {
  const router = useRouter();
  const selectId = useId();
  const seg = SEGMENTS[detail.quadrant];
  const ranks = countries ? computeRanks(detail, countries) : undefined;
  const options = countries ? [...countries].sort((a, b) => a.name.localeCompare(b.name)) : [detail];

  return (
    <section aria-labelledby={`${selectId}-name`} className="flex flex-wrap overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex flex-[1_1_460px] flex-col justify-center gap-4 px-6 py-9 sm:px-11 sm:py-10">
        <nav aria-label="Breadcrumb" className="text-[13px] text-fg-muted">
          <Link href="/" className="link">
            Overview
          </Link>
          <span aria-hidden="true">&nbsp;&nbsp;/&nbsp;&nbsp;</span>
          Countries
          <span aria-hidden="true">&nbsp;&nbsp;/&nbsp;&nbsp;</span>
          <span className="text-fg" aria-current="page">
            {detail.name}
          </span>
        </nav>
        <h1 id={`${selectId}-name`} className="m-0 font-display text-[52px] font-bold leading-[0.95] tracking-[-0.04em] sm:text-[72px]">
          {detail.name}
        </h1>
        <div className="flex flex-wrap gap-2">
          <span
            className="rounded-pill px-3.5 py-1.5 text-[13px] font-bold"
            style={{ background: seg.color, color: detail.quadrant === "lagging" ? colors.fg.DEFAULT : colors.amber.ink }}
          >
            {seg.label}
          </span>
          <span className="rounded-pill bg-mint-wash px-3.5 py-1.5 text-[13px] font-medium text-fg-bright">{detail.region}</span>
          {detail.income_group && (
            <span className="rounded-pill bg-mint-wash px-3.5 py-1.5 text-[13px] font-medium text-fg-bright">{detail.income_group}</span>
          )}
        </div>
        {ranks ? (
          <p className="m-0 max-w-[480px] text-base leading-[1.55] text-fg-lead">{narrative(detail, ranks)}</p>
        ) : failed ? null : (
          <Skeleton className="h-12 max-w-[480px]" />
        )}
        <label htmlFor={selectId} className="mt-1 flex items-center gap-2.5 text-[13px] text-fg-soft">
          Switch country
          <select
            id={selectId}
            className="select-pill min-h-[42px]"
            value={detail.iso3}
            onChange={(e) => router.push(`/countries/${e.target.value}`)}
          >
            {options.map((c) => (
              <option key={c.iso3} value={c.iso3}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="relative min-h-[300px] min-w-0 flex-[1_1_520px] bg-inset sm:min-h-[360px]">
        {world && countries ? (
          <LocatorMap world={world} country={detail} all={countries} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-fg-muted">{failed ? "Map unavailable" : "Loading map…"}</div>
        )}
      </div>
    </section>
  );
}
