"use client";

import Link from "next/link";
import { ErrorState, Loading, Skeleton } from "@/components/ui/states";
import { ApiError, getCountries, getCountry, getWorld } from "@/lib/api";
import { colors } from "@/lib/tokens";
import { derivePeers } from "@/lib/peers";
import { useAsync } from "@/lib/useAsync";
import { CountryHero, computeRanks } from "./CountryHero";
import { DriversPanel, ExclusionPanel, IndicatorPanel, OpportunityPanel, PeerTable, ScoreTiles } from "./CountryPanels";

function CountrySkeleton() {
  return (
    <Loading label="Loading country profile">
      <div className="flex flex-col gap-[18px]">
        <Skeleton className="h-[360px] !rounded-card" />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-[18px]">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-[130px] !rounded-tile" />
          ))}
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-[18px]">
          <Skeleton className="h-[420px] !rounded-card" />
          <Skeleton className="h-[420px] !rounded-card" />
        </div>
      </div>
    </Loading>
  );
}

export function CountryView({ iso3 }: { iso3: string }) {
  const detail = useAsync(`country:${iso3}`, () => getCountry(iso3));
  const countries = useAsync("countries", getCountries);
  const world = useAsync("world", getWorld);

  if (detail.error) {
    const notFound = detail.error instanceof ApiError && detail.error.status === 404;
    return (
      <div className="card p-[26px]">
        <h1 className="h2 mb-4">{notFound ? `We don’t score “${iso3.toUpperCase()}” yet` : "Country profile unavailable"}</h1>
        {notFound ? (
          <p className="m-0 text-fg-soft">
            Pick a country from the{" "}
            <Link href="/" className="link">
              Overview
            </Link>{" "}
            or try <Link href="/countries/NGA" className="link">Nigeria</Link>.
          </p>
        ) : (
          <ErrorState error={detail.error} onRetry={detail.reload} />
        )}
      </div>
    );
  }

  const raw = detail.data;
  if (!raw) return <CountrySkeleton />;
  // The API may send no peers: pick comparison countries from the list instead.
  const d = raw.peers.length === 0 && countries.data ? { ...raw, peers: derivePeers(raw, countries.data) } : raw;
  const hasDrivers = d.drivers.length > 0;
  const hasExclusion = Object.values(d.exclusion).some((g) => g.length >= 2);
  const ranks = countries.data ? computeRanks(d, countries.data) : undefined;

  return (
    <>
      <CountryHero detail={d} countries={countries.data} world={world.data} failed={Boolean(countries.error ?? world.error)} />
      <ScoreTiles d={d} ranks={ranks} />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-[18px]">
        <IndicatorPanel
          title="Access to finance"
          score={d.access_score}
          color={colors.blue}
          chipBg={colors.chip.access.bg}
          sub="Bar = position between the sample low and high"
          items={d.indicators.access}
        />
        <IndicatorPanel
          title="Green readiness"
          score={d.green_score}
          color={colors.green}
          chipBg={colors.chip.leaders.bg}
          sub="Lower CO2 intensity scores higher"
          items={d.indicators.green}
        />
      </div>

      {(hasDrivers || hasExclusion) && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-[18px]">
          {hasDrivers && <DriversPanel d={d} />}
          {hasExclusion && <ExclusionPanel d={d} />}
        </div>
      )}

      <OpportunityPanel d={d} />
      <PeerTable d={d} countries={countries.data} />
    </>
  );
}
