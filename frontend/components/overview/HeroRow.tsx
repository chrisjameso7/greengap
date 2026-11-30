import Link from "next/link";
import { IllustrativeBadge, Skeleton } from "@/components/ui/states";
import { fmtPeople } from "@/lib/format";
import { regionKeyOf } from "@/lib/segments";
import type { Country } from "@/lib/types";
import type { AsyncState } from "@/lib/useAsync";

export function HeroCard({ economies }: { economies?: number }) {
  return (
    <div className="card min-w-0 flex-[999_1_560px] overflow-hidden px-6 py-9 sm:px-11 sm:pb-10 sm:pt-11">
      <div aria-hidden="true" className="absolute -right-[120px] -top-[140px] h-[420px] w-[420px] rounded-full border-[60px] border-decor-ring" />
      <div aria-hidden="true" className="absolute -bottom-[90px] right-[60px] h-[180px] w-[180px] rounded-full bg-decor-disc" />
      <div className="relative flex max-w-[680px] flex-col gap-[18px]">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-pill bg-mint-wash px-3 py-1.5 text-xs font-semibold text-mint">Finance track · SDG 12</span>
          <IllustrativeBadge />
        </div>
        <h1 className="m-0 font-display text-[40px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[54px]">
          Capital is missing where green potential is <span className="text-amber">highest.</span>
        </h1>
        <p className="m-0 max-w-[560px] text-[17px] leading-[1.55] text-fg-lead">
          GreenGap scores {economies ? `${economies} economies` : "economies"} on access to formal finance and on green readiness, then shows lenders exactly
          where the two don’t meet.
        </p>
        <div className="mt-1.5 flex flex-wrap gap-2.5">
          <a href="#map" className="rounded-pill bg-mint px-[22px] py-3.5 font-semibold text-page shadow-cta-flat transition-colors hover:bg-mint-hover">
            Explore the gap
          </a>
          <Link href="/score" className="btn-ghost px-[22px] py-3.5">
            Score a profile →
          </Link>
        </div>
      </div>
    </div>
  );
}

export function GapHeadlineCard({ state }: { state: AsyncState<Country[]> }) {
  const gap = state.data?.filter((c) => c.quadrant === "green_gap");
  const total = gap?.reduce((s, c) => s + c.unbanked_adults, 0) ?? 0;
  const ssa = gap?.filter((c) => regionKeyOf(c.region) === "ssa").length ?? 0;
  return (
    <div className="relative flex min-h-[300px] flex-[1_1_340px] flex-col justify-between gap-6 overflow-hidden rounded-card bg-amber p-8 text-amber-ink">
      <div aria-hidden="true" className="absolute -bottom-[70px] -right-[70px] h-[260px] w-[260px] rounded-full border-[40px] border-amber-soft" />
      <div aria-hidden="true" className="absolute right-10 top-9 h-16 w-16 rotate-12 rounded-[20px] bg-amber-ink" />
      <div className="relative max-w-[200px] text-sm font-semibold">Unbanked adults living in Green Gap countries</div>
      <div className="relative" aria-live="polite">
        {gap ? (
          <>
            <div className="num text-[64px] font-bold leading-[0.9] tracking-[-0.04em] sm:text-[80px]">{fmtPeople(total)}</div>
            <div className="mt-2.5 text-sm font-medium">
              across {gap.length} {gap.length === 1 ? "country" : "countries"}
              {ssa > 0 && ` · ${ssa} in Sub-Saharan Africa`}
            </div>
          </>
        ) : state.error ? (
          <div className="text-sm font-semibold">Figures unavailable — {state.error.message}</div>
        ) : (
          <>
            <Skeleton className="h-[72px] w-[260px] !bg-[#E9A23F]" />
            <Skeleton className="mt-3 h-4 w-[220px] !bg-[#E9A23F]" />
          </>
        )}
      </div>
    </div>
  );
}
