import { RingGauge } from "@/components/charts/RingGauge";
import { Skeleton } from "@/components/ui/states";
import { fmtPeople, median } from "@/lib/format";
import { isMock } from "@/lib/api";
import { colors } from "@/lib/tokens";
import type { Country, Meta } from "@/lib/types";
import type { AsyncState } from "@/lib/useAsync";

function Tile({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`tile px-6 py-[22px] ${className ?? ""}`}>{children}</div>;
}
const Label = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[13px] font-medium text-fg-muted">{children}</div>
);
const Big = ({ children }: { children: React.ReactNode }) => (
  <div className="num mt-2.5 text-[40px] font-bold tracking-[-0.02em]">{children}</div>
);
const ValueSkeleton = () => <Skeleton className="mt-3 h-10 w-28" />;

const pct1 = (v: number | undefined) => (v === undefined ? "—" : `${(v * 100).toFixed(1)}%`);

export function StatTiles({ countries, meta }: { countries: AsyncState<Country[]>; meta: AsyncState<Meta> }) {
  const list = countries.data;
  const gap = list?.filter((c) => c.quadrant === "green_gap");
  const sorted = list ? [...list].sort((a, b) => Number(b.quadrant === "green_gap") - Number(a.quadrant === "green_gap")) : [];
  const acctValues = list?.flatMap((c) => (c.account_ownership === undefined ? [] : [c.account_ownership])) ?? [];
  const acct = median(acctValues);
  /** The backend's list endpoint has no account or borrowing data: show the two index medians instead. */
  const indexTiles = Boolean(list) && acctValues.length === 0;
  const borrow = list && median(list.flatMap((c) => (c.borrowed_formal === undefined ? [] : [c.borrowed_formal])));
  const gapBorrow = gap && median(gap.flatMap((c) => (c.borrowed_formal === undefined ? [] : [c.borrowed_formal])));
  const change = meta.data?.summary?.account_ownership_change;
  const m = meta.data;
  /** Placeholder while loading, or a dash if the countries request failed. */
  const pending = countries.error ? <Big>—</Big> : <ValueSkeleton />;

  return (
    <section aria-label="Key figures" className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[18px]">
      <Tile>
        <Label>Green Gap countries</Label>
        {list && gap ? (
          <>
            <Big>
              {gap.length}
              <span className="text-lg text-fg-muted"> / {list.length}</span>
            </Big>
            <div className="mt-3.5 flex gap-1" aria-hidden="true">
              {sorted.map((c) => (
                <span
                  key={c.iso3}
                  className="h-2.5 flex-1 rounded-pill"
                  style={{ background: c.quadrant === "green_gap" ? colors.amber.DEFAULT : "#24372F" }}
                />
              ))}
            </div>
          </>
        ) : (
          pending
        )}
      </Tile>

      {indexTiles && list ? (
        <>
          <Tile>
            <Label>Median access score</Label>
            <Big>
              {(median(list.map((c) => c.access_score)) ?? 0).toFixed(1)}
              <span className="text-lg text-fg-muted"> / 100</span>
            </Big>
            <div className="mt-3 inline-flex rounded-pill bg-chip-access-bg px-2.5 py-[5px] text-xs font-semibold text-chip-access-fg">
              {list.length} economies scored
            </div>
          </Tile>
          <Tile>
            <Label>Median green readiness</Label>
            <Big>
              {(median(list.map((c) => c.green_score)) ?? 0).toFixed(1)}
              <span className="text-lg text-fg-muted"> / 100</span>
            </Big>
            {gap && gap.length > 0 && (
              <div className="mt-3 inline-flex rounded-pill bg-amber-wash px-2.5 py-[5px] text-xs font-semibold text-amber-light">
                Green Gap median: {(median(gap.map((c) => c.green_score)) ?? 0).toFixed(1)}
              </div>
            )}
          </Tile>
        </>
      ) : (
        <>
          <Tile>
            <Label>Median account ownership</Label>
            {list ? (
              <>
                <Big>{pct1(acct)}</Big>
                {change && (
                  <div className="mt-3 inline-flex rounded-pill bg-chip-leaders-bg px-2.5 py-[5px] text-xs font-semibold text-chip-leaders-fg">
                    {change.pts >= 0 ? "▲" : "▼"} {Math.abs(change.pts).toFixed(1)} pts since {change.since}
                  </div>
                )}
              </>
            ) : (
              pending
            )}
          </Tile>

          <Tile>
            <Label>Borrowed from a formal lender</Label>
            {list ? (
              <>
                <Big>{pct1(borrow)}</Big>
                {gapBorrow !== undefined && (
                  <div className="mt-3 inline-flex rounded-pill bg-amber-wash px-2.5 py-[5px] text-xs font-semibold text-amber-light">
                    Green Gap median: {pct1(gapBorrow)}
                  </div>
                )}
              </>
            ) : (
              pending
            )}
          </Tile>
        </>
      )}

      <Tile className="flex items-center gap-[18px]">
        {m ? (
          <>
            <RingGauge value={m.model_metrics.auc} color={colors.mint.DEFAULT} label={`Access model AUC ${m.model_metrics.auc.toFixed(2)}`}>
              <span className="num text-lg font-bold">{m.model_metrics.auc.toFixed(2).replace(/^0/, "")}</span>
            </RingGauge>
            <div>
              <Label>Access model AUC</Label>
              <div className="mt-1.5 text-[13px] text-fg-bright">
                {m.model_metrics.model_type} · F1 {m.model_metrics.f1.toFixed(2)}
                {m.model_metrics.is_mock && !isMock && (
                  <>
                    <br />
                    <span className="text-amber-light">Placeholder metrics</span>
                  </>
                )}
                {m.model_metrics.test_n !== undefined && (
                  <>
                    <br />
                    test n = {fmtPeople(m.model_metrics.test_n)} adults
                  </>
                )}
              </div>
            </div>
          </>
        ) : meta.error ? (
          <div className="text-[13px] text-fg-soft">Model metrics unavailable.</div>
        ) : (
          <>
            <Skeleton className="h-[84px] w-[84px] flex-none !rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-2 h-4 w-24" />
            </div>
          </>
        )}
      </Tile>
    </section>
  );
}
