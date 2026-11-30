"use client";

import { useState } from "react";
import { QuadrantChart } from "@/components/charts/QuadrantChart";
import { Loading, Skeleton, Unavailable } from "@/components/ui/states";
import { getCountries, getMeta, getWorld, quadrantSplit } from "@/lib/api";
import { REGIONS, inRegion, type RegionKey } from "@/lib/segments";
import { useAsync } from "@/lib/useAsync";
import { CountryTable } from "./CountryTable";
import { GapHeadlineCard, HeroCard } from "./HeroRow";
import { LeverCard, SegmentMix } from "./InsightColumn";
import { GapRankList, MapCard } from "./MapSection";
import { StatTiles } from "./StatTiles";

export function OverviewView() {
  const countries = useAsync("countries", getCountries);
  const meta = useAsync("meta", getMeta);
  const world = useAsync("world", getWorld);
  const [regionKey, setRegionKey] = useState<RegionKey>("all");
  const [hover, setHover] = useState("NGA");

  const region = REGIONS.find((r) => r.key === regionKey) ?? REGIONS[0]!;
  const list = countries.data?.filter((c) => inRegion(c.region, region.key));
  const failed = Boolean(countries.error);
  const split = quadrantSplit(countries.data ?? [], meta.data);
  const hoverIso = countries.data?.some((c) => c.iso3 === hover) ? hover : (countries.data?.[0]?.iso3 ?? hover);

  return (
    <>
      <section className="flex flex-wrap gap-[18px]">
        <HeroCard economies={countries.data?.length} />
        <GapHeadlineCard state={countries} />
      </section>

      <StatTiles countries={countries} meta={meta} />

      <section aria-label="Map" className="flex flex-wrap gap-[18px]">
        <MapCard countries={countries} world={world} region={region} onRegion={setRegionKey} hover={hoverIso} onHover={setHover} />
        <GapRankList list={list} failed={failed} />
      </section>

      <section aria-label="Segments" className="flex flex-wrap gap-[18px]">
        <div className="card min-w-0 flex-[999_1_640px] p-[26px]">
          <h2 className="h2">Access vs green readiness</h2>
          <p className="sub mb-[18px]">
            Bubble size = unbanked adults · {split.label}
            {split.label !== "split at 50" && ` (${split.access.toFixed(1)} / ${split.green.toFixed(1)})`}
          </p>
          {failed ? (
            <Unavailable />
          ) : list ? (
            <QuadrantChart list={list} split={split} />
          ) : (
            <Loading label="Loading chart">
              <Skeleton className="h-[400px]" />
            </Loading>
          )}
        </div>
        <div className="flex flex-[1_1_320px] flex-col gap-[18px]">
          <LeverCard meta={meta.data} failed={Boolean(meta.error)} />
          <SegmentMix list={list} regionName={region.name} failed={failed} />
        </div>
      </section>

      <CountryTable list={list} regionName={region.name} error={countries.error} onRetry={countries.reload} />

      <footer className="flex flex-wrap justify-between gap-3 px-2 py-1 text-xs text-fg-faint">
        <span>
          Access: Findex account ownership + IMF FAS access points · Green readiness: WB Enterprise Surveys, renewables share, CO2
          intensity · Map: Natural Earth
        </span>
        <span>Team Ultron · 10Alytics Global Hackathon 2026</span>
      </footer>
    </>
  );
}
