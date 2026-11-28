"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { SegmentChip } from "@/components/ui/SegmentChip";
import { ErrorState, Loading, Skeleton } from "@/components/ui/states";
import { fmtPeople, fmtSigned } from "@/lib/format";
import { colors } from "@/lib/tokens";
import type { Country } from "@/lib/types";

const SORTS = {
  gap: { label: "Gap score", key: (c: Country) => c.green_score - c.access_score },
  unbanked: { label: "Unbanked adults", key: (c: Country) => c.unbanked_adults },
  access: { label: "Access", key: (c: Country) => c.access_score },
  green: { label: "Green readiness", key: (c: Country) => c.green_score },
} as const;
type SortKey = keyof typeof SORTS;

const cell = "bg-surface-2 px-3.5 py-3";
const th = "px-3.5 py-1.5 font-medium";

function ScoreBar({ value, color }: { value: number; color: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="h-1.5 w-[90px] rounded-pill bg-track-3" aria-hidden="true">
        <span className="block h-1.5 rounded-pill" style={{ width: `${value}%`, background: color }} />
      </span>
      <span className="num font-semibold">{Math.round(value)}</span>
    </span>
  );
}

export function CountryTable({
  list,
  regionName,
  error,
  onRetry,
}: {
  list: Country[] | undefined;
  regionName: string;
  error?: Error;
  onRetry?: () => void;
}) {
  const [sort, setSort] = useState<SortKey>("gap");
  const selectId = useId();
  const rows = list ? [...list].sort((a, b) => SORTS[sort].key(b) - SORTS[sort].key(a)) : [];

  return (
    <section aria-labelledby={`${selectId}-title`} className="card p-[26px]">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${selectId}-title`} className="h2">
          All countries <span className="font-medium text-fg-muted">· {regionName}</span>
        </h2>
        <label htmlFor={selectId} className="flex items-center gap-2.5 text-[13px] text-fg-soft">
          Sort by
          <select id={selectId} className="select-pill" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            {Object.entries(SORTS).map(([k, s]) => (
              <option key={k} value={k}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : list ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-separate border-spacing-x-0 border-spacing-y-1.5 text-sm">
            <thead>
              <tr className="text-left text-xs text-fg-muted">
                <th scope="col" className={th}>Country</th>
                <th scope="col" className={th}>Region</th>
                <th scope="col" className={th}>Access</th>
                <th scope="col" className={th}>Green</th>
                <th scope="col" className={`${th} text-right`}>Gap</th>
                <th scope="col" className={`${th} text-right`}>Unbanked</th>
                <th scope="col" className={th}>Segment</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const gap = c.green_score - c.access_score;
                return (
                  <tr key={c.iso3}>
                    <td className={`${cell} rounded-l-row font-semibold`}>
                      <Link href={`/countries/${c.iso3}`} className="text-fg transition-colors hover:text-mint-hover">
                        {c.name}
                      </Link>
                    </td>
                    <td className={`${cell} text-fg-muted`}>{c.region}</td>
                    <td className={cell}>
                      <ScoreBar value={c.access_score} color={colors.blue} />
                    </td>
                    <td className={cell}>
                      <ScoreBar value={c.green_score} color={colors.green} />
                    </td>
                    <td className={`${cell} num text-right font-bold ${gap > 0 ? "text-amber" : "text-fg-muted"}`}>{fmtSigned(gap)}</td>
                    <td className={`${cell} num text-right font-semibold`}>{fmtPeople(c.unbanked_adults)}</td>
                    <td className={`${cell} rounded-r-row`}>
                      <SegmentChip quadrant={c.quadrant} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Loading label="Loading countries">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="mb-1.5 h-[46px]" />
          ))}
        </Loading>
      )}
    </section>
  );
}
