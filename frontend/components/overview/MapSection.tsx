"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { WorldMap } from "@/components/charts/WorldMap";
import { LegendSwatch, SegmentChip } from "@/components/ui/SegmentChip";
import { ErrorState, Loading, Skeleton, Unavailable } from "@/components/ui/states";
import { fmtPeople, fmtSigned } from "@/lib/format";
import { QUADRANTS, REGIONS, SEGMENTS, inRegion, type RegionDef, type RegionKey } from "@/lib/segments";
import { colors } from "@/lib/tokens";
import type { Country } from "@/lib/types";
import type { AsyncState } from "@/lib/useAsync";
import type { World } from "@/lib/world";

export function RegionPills({ value, onChange }: { value: RegionKey; onChange: (r: RegionKey) => void }) {
  return (
    <div role="group" aria-label="Region" className="pill-group">
      {REGIONS.map((r) => (
        <button key={r.key} type="button" className="pill-btn" aria-pressed={r.key === value} onClick={() => onChange(r.key)}>
          {r.label}
        </button>
      ))}
    </div>
  );
}

export function MapInfoCard({ country }: { country: Country | undefined }) {
  return (
    <div
      aria-live="polite"
      className="min-w-[210px] rounded-[20px] border border-border-strong bg-surface-raised px-[18px] py-4 shadow-float sm:absolute sm:bottom-4 sm:left-4"
    >
      {country ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-[17px] font-semibold">{country.name}</span>
            <SegmentChip quadrant={country.quadrant} className="!px-2.5 !py-[3px] !text-[11px]" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {[
              ["Access", String(Math.round(country.access_score))],
              ["Green", String(Math.round(country.green_score))],
              ["Unbanked", fmtPeople(country.unbanked_adults)],
            ].map(([k, v]) => (
              <div key={k}>
                <div className="text-[11px] text-fg-muted">{k}</div>
                <div className="num text-xl font-bold">{v}</div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-[13px] text-fg-muted">Hover a scored country</div>
      )}
    </div>
  );
}

function MapLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 rounded-[18px] border border-border-nav bg-[#0F1E19E6] px-4 py-3.5 text-xs text-fg-bright sm:absolute sm:right-4 sm:top-4 sm:flex-col sm:gap-2">
      {QUADRANTS.map((q) => (
        <span key={q} className="flex items-center gap-2">
          <LegendSwatch color={SEGMENTS[q].color} />
          {SEGMENTS[q].label}
        </span>
      ))}
      <span className="flex items-center gap-2">
        <LegendSwatch color={colors.unscored} bordered />
        Not scored
      </span>
    </div>
  );
}

export function MapCard({
  countries,
  world,
  region,
  onRegion,
  hover,
  onHover,
}: {
  countries: AsyncState<Country[]>;
  world: AsyncState<World>;
  region: RegionDef;
  onRegion: (r: RegionKey) => void;
  hover: string;
  onHover: (iso3: string) => void;
}) {
  const router = useRouter();
  const list = countries.data;
  const byIso = useMemo(() => new Map((list ?? []).map((c) => [c.iso3, c])), [list]);

  const fills = useMemo(() => {
    const out: Record<string, string> = {};
    for (const c of list ?? []) out[c.iso3] = inRegion(c.region, region.key) ? SEGMENTS[c.quadrant].color : colors.outside;
    return out;
  }, [list, region.key]);

  const isInteractive = useCallback((iso: string) => byIso.has(iso), [byIso]);
  const onSelect = useCallback((iso: string) => router.push(`/countries/${iso}`), [router]);

  const error = countries.error ?? world.error;
  const retry = () => {
    if (countries.error) countries.reload();
    if (world.error) world.reload();
  };

  return (
    <div id="map" className="card min-w-0 flex-[999_1_640px] scroll-mt-28 p-[26px]">
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div>
          <h2 className="h2">The Green Gap, mapped</h2>
          <p className="sub mb-0">Hover a country · click a region to zoom</p>
        </div>
        <RegionPills value={region.key} onChange={onRegion} />
      </div>

      {error ? (
        <ErrorState error={error} onRetry={retry} className="mt-[18px]" />
      ) : (
        <div className="relative mt-[18px] flex flex-col gap-3 sm:block">
          <div className="overflow-hidden rounded-tile border border-border-hair bg-inset">
            {world.data && list ? (
              <WorldMap
                world={world.data}
                fills={fills}
                defaultFill={colors.unscored}
                box={region.box}
                label={`World map coloured by segment, ${region.name}`}
                onHover={onHover}
                onSelect={onSelect}
                isInteractive={isInteractive}
              />
            ) : (
              <Loading label="Loading map">
                <div className="flex aspect-[960/470] w-full items-center justify-center text-fg-muted">Loading map…</div>
              </Loading>
            )}
          </div>
          <MapInfoCard country={byIso.get(hover)} />
          <MapLegend />
        </div>
      )}
    </div>
  );
}

export function GapRankList({ list, failed }: { list: Country[] | undefined; failed: boolean }) {
  const ranked = (list ?? [])
    .map((c) => ({ c, gap: c.green_score - c.access_score }))
    .filter((x) => x.gap > 0)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 6);
  const maxGap = ranked[0]?.gap ?? 1;

  return (
    <aside aria-label="Largest green gaps" className="card flex flex-[1_1_320px] flex-col gap-2.5 p-[26px]">
      <h2 className="h2">Largest gaps</h2>
      <p className="mb-1.5 mt-0 text-[13px] text-fg-muted">Green readiness minus access</p>
      {failed ? (
        <Unavailable />
      ) : !list ? (
        <Loading label="Loading gaps">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="mb-2.5 h-[62px]" />
          ))}
        </Loading>
      ) : ranked.length === 0 ? (
        <p className="text-fg-soft">No country in this region has a positive gap.</p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
          {ranked.map(({ c, gap }, i) => (
            <li key={c.iso3}>
              <Link href={`/countries/${c.iso3}`} className="flex items-center gap-3.5 rounded-[18px] p-3 text-fg transition-colors hover:bg-surface-hover">
                <span
                  className="num flex h-[38px] w-[38px] flex-none items-center justify-center rounded-xl font-bold"
                  style={i === 0 ? { background: colors.amber.DEFAULT, color: colors.amber.ink } : { background: colors.track[2], color: colors.fg.DEFAULT }}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-2">
                    <span className="font-semibold">{c.name}</span>
                    <span className="num font-bold text-amber">{fmtSigned(gap)}</span>
                  </span>
                  <span className="mt-2 block h-1.5 rounded-pill bg-track-2" aria-hidden="true">
                    <span className="block h-1.5 rounded-pill bg-amber" style={{ width: `${Math.round((gap / maxGap) * 100)}%` }} />
                  </span>
                  <span className="mt-1.5 block text-xs text-fg-muted">{fmtPeople(c.unbanked_adults)} unbanked</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
