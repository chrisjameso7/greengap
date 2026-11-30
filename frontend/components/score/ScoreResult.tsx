import Link from "next/link";
import { DivergingBars } from "@/components/charts/DivergingBars";
import { RingGauge } from "@/components/charts/RingGauge";
import { ErrorState, Loading, Skeleton } from "@/components/ui/states";
import { fmtPts, fmtSigned } from "@/lib/format";
import { factorLabel } from "@/lib/profile";
import type { ProductMatch } from "@/lib/products";
import { colors } from "@/lib/tokens";
import type { Band, ScoreRequest, ScoreResponse } from "@/lib/types";

/** Effects smaller than half a percentage point are left out of the explanation. */
const MIN_EFFECT = 0.005;

const BAND: Record<Band, { label: string; color: string; headline: string }> = {
  low: { label: "Low", color: colors.amber.DEFAULT, headline: "Likely shut out of formal finance today." },
  medium: { label: "Medium", color: colors.blue, headline: "Within reach with the right product." },
  high: { label: "High", color: colors.mint.DEFAULT, headline: "Well served by formal finance." },
};

export function ScoreHero({
  result,
  stale,
  error,
  onRetry,
  countryName,
  average,
}: {
  result: ScoreResponse | undefined;
  stale: boolean;
  error: Error | undefined;
  onRetry: () => void;
  countryName: string;
  /** Country average account ownership, 0–1. */
  average: number | undefined;
}) {
  const prob = result ? Math.round(result.probability * 100) : 0;
  const band = result ? BAND[result.band] : undefined;
  const avg = average === undefined ? undefined : Math.round(average * 100);
  const diff = avg === undefined ? undefined : prob - avg;

  return (
    <div className="card flex flex-wrap items-center gap-[30px] overflow-hidden p-6 sm:p-[30px]">
      <div aria-hidden="true" className="absolute -bottom-[120px] -right-20 h-[300px] w-[300px] rounded-full border-[48px] border-decor-ring" />
      {error && !result ? (
        <div className="relative w-full">
          <ErrorState error={error} onRetry={onRetry} />
        </div>
      ) : !result || !band ? (
        <Loading label="Scoring profile">
          <div className="flex flex-wrap items-center gap-[30px]">
            <Skeleton className="h-[220px] w-[220px] !rounded-full" />
            <div className="flex flex-col gap-3">
              <Skeleton className="h-8 w-40 !rounded-pill" />
              <Skeleton className="h-8 w-72" />
              <Skeleton className="h-16 w-64" />
            </div>
          </div>
        </Loading>
      ) : (
        <>
          <div className={`relative transition-opacity ${stale ? "opacity-70" : ""}`}>
            <RingGauge
              value={result.probability}
              color={band.color}
              size={220}
              inner={176}
              glow={`${band.color}33`}
              label={`Likelihood of having formal finance: ${prob}%`}
            >
              <span className="num text-[64px] font-bold leading-none tracking-[-0.04em]">
                {prob}
                <span className="text-[26px]">%</span>
              </span>
              <span className="mt-1 text-xs text-fg-muted">likelihood</span>
            </RingGauge>
          </div>
          <div className="relative flex flex-[1_1_260px] flex-col gap-3.5" aria-live="polite">
            <span className="self-start rounded-pill px-4 py-[7px] text-sm font-bold text-mint-ink" style={{ background: band.color }}>
              {band.label} access
            </span>
            <div className="font-display text-[26px] font-semibold leading-[1.2] tracking-[-0.02em]">{band.headline}</div>
            <div className="flex flex-wrap gap-2.5">
              <div className="rounded-row bg-surface-2 px-4 py-3">
                <div className="text-xs text-fg-muted">{countryName} average</div>
                <div className="num text-[22px] font-bold">{avg === undefined ? "—" : `${avg}%`}</div>
              </div>
              <div className="rounded-row bg-surface-2 px-4 py-3">
                <div className="text-xs text-fg-muted">Difference</div>
                <div
                  className="num text-[22px] font-bold"
                  style={{ color: diff === undefined || diff >= 0 ? colors.mint.DEFAULT : colors.amber.light }}
                >
                  {diff === undefined ? "—" : `${fmtSigned(diff)} pts`}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function WhyThisScore({
  result,
  request,
  countryName,
  note,
}: {
  result: ScoreResponse | undefined;
  request: ScoreRequest;
  countryName: string;
  /** Optional line under the chart saying what the effects are measured against. */
  note?: string;
}) {
  // The trained model explains scores against a fixed reference profile, so answers that
  // match the reference come back with an effect of 0; they carry no information here.
  const items = (result?.top_factors ?? [])
    .filter((f) => Math.abs(f.effect) >= MIN_EFFECT)
    .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect))
    .slice(0, 6)
    .map((f) => ({ label: factorLabel(f.feature, request, countryName), effect: f.effect }));
  return (
    <div className="card p-[26px]">
      <h2 className="h2">Why this score</h2>
      <p className="sub mb-4">The answers that move this likelihood most (pts)</p>
      {result && items.length === 0 ? (
        <p className="m-0 text-[13px] text-fg-soft">None of these answers moves the likelihood noticeably.</p>
      ) : result ? (
        // The design's scale is ±26 pts; widen it when the model returns larger effects.
        <DivergingBars items={items} maxPts={Math.max(26, ...items.map((i) => Math.ceil(Math.abs(i.effect) * 100)))} />
      ) : (
        Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="my-3 h-4" />)
      )}
      {result && note && <p className="mb-0 mt-3 text-xs text-fg-faint">{note}</p>}
    </div>
  );
}

const PRODUCT_COLORS = [colors.mint.DEFAULT, colors.amber.DEFAULT, colors.blue];

export function ProductCards({ products }: { products: ProductMatch[] }) {
  return (
    <div className="card flex flex-col gap-2.5 p-[26px]">
      <h2 className="h2">Best-fit products</h2>
      <p className="mb-1.5 mt-0 text-[13px] text-fg-muted">Matched to this profile’s barriers</p>
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {products.map((p, i) => (
          <li key={p.name} className="flex gap-3.5 rounded-[20px] bg-surface-2 p-3.5">
            <span
              aria-hidden="true"
              className="num flex h-10 w-10 flex-none items-center justify-center rounded-xl font-bold text-mint-ink"
              style={{ background: PRODUCT_COLORS[i] }}
            >
              0{i + 1}
            </span>
            <span>
              <span className="block font-semibold">
                {p.name}{" "}
                <span className="ml-1 whitespace-nowrap rounded-pill bg-chip-leaders-bg px-2 py-0.5 text-[11px] font-bold text-mint">{p.tag}</span>
              </span>
              <span className="mt-1 block text-[13px] leading-[1.45] text-fg-lead">{p.why}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function LeverBanner({
  result,
  request,
  countryName,
}: {
  result: ScoreResponse | undefined;
  request: ScoreRequest;
  countryName: string;
}) {
  const iso3 = request.economy;
  const worst = result?.top_factors.slice().sort((a, b) => a.effect - b.effect)[0];
  return (
    <div className="relative flex flex-wrap items-center justify-between gap-3.5 overflow-hidden rounded-[28px] bg-amber px-[26px] py-[22px] text-amber-ink">
      <div aria-hidden="true" className="absolute -left-[30px] -top-10 h-[120px] w-[120px] rounded-full border-[22px] border-amber-soft" />
      <div className="relative pl-[70px] text-[15px]">
        <b>Biggest single lever:</b>{" "}
        {worst && worst.effect < 0
          ? `${factorLabel(worst.feature, request, countryName)} (${fmtPts(worst.effect)} pts) — fixing this moves the score most.`
          : worst
            ? "No answer is holding this profile back."
            : "…"}
      </div>
      <Link
        href={`/countries/${iso3}`}
        className="relative rounded-pill bg-amber-ink px-[18px] py-3 font-semibold text-amber transition-colors hover:text-amber-soft"
      >
        {countryName} profile →
      </Link>
    </div>
  );
}
