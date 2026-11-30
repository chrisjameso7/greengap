import { Skeleton, Unavailable } from "@/components/ui/states";
import { QUADRANTS, SEGMENTS } from "@/lib/segments";
import type { Country, Meta } from "@/lib/types";

export function LeverCard({ meta, failed }: { meta: Meta | undefined; failed: boolean }) {
  const lever = meta?.summary?.biggest_lever;
  if (failed || (meta && !lever)) return null;
  return (
    <div className="relative overflow-hidden rounded-card bg-mint p-[26px] text-mint-ink">
      <div aria-hidden="true" className="absolute -right-10 -top-10 h-[150px] w-[150px] rounded-full bg-mint-soft" />
      <div className="relative text-sm font-semibold">Biggest single lever</div>
      {lever ? (
        <>
          <div className="num relative mt-2.5 text-[30px] font-bold leading-[1.1] tracking-[-0.02em]">{lever.title}</div>
          <p className="relative mb-0 mt-2.5 text-sm leading-normal">{lever.note}</p>
        </>
      ) : (
        <>
          <Skeleton className="relative mt-3 h-8 w-4/5 !bg-[#4FD893]" />
          <Skeleton className="relative mt-3 h-12 !bg-[#4FD893]" />
        </>
      )}
    </div>
  );
}

export function SegmentMix({ list, regionName, failed }: { list: Country[] | undefined; regionName: string; failed: boolean }) {
  const mix = QUADRANTS.map((q) => ({ q, n: (list ?? []).filter((c) => c.quadrant === q).length })).filter((m) => m.n > 0);
  return (
    <div className="card flex-1 p-[26px]">
      <div className="text-[13px] font-medium text-fg-muted">Segment mix · {regionName}</div>
      {failed ? (
        <Unavailable className="mt-3.5" />
      ) : list ? (
        <>
          <div className="my-3.5 mb-4 flex h-[18px] gap-[3px] overflow-hidden rounded-pill" aria-hidden="true">
            {mix.map((m) => (
              <span key={m.q} style={{ flex: m.n, background: SEGMENTS[m.q].color }} />
            ))}
          </div>
          <dl className="m-0">
            {mix.map((m) => (
              <div key={m.q} className="flex justify-between border-t border-border-hair py-[7px]">
                <dt className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px]" style={{ background: SEGMENTS[m.q].color }} />
                  {SEGMENTS[m.q].label}
                </dt>
                <dd className="num m-0 font-bold">{m.n}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <>
          <Skeleton className="my-3.5 h-[18px] !rounded-pill" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="mt-2 h-6" />
          ))}
        </>
      )}
    </div>
  );
}
