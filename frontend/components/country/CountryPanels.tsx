"use client";

import { useState } from "react";
import { DivergingBars } from "@/components/charts/DivergingBars";
import { RingGauge } from "@/components/charts/RingGauge";
import { LegendSwatch } from "@/components/ui/SegmentChip";
import { featureLabel, fmtPct, fmtPeople, fmtSigned, median, ordinal } from "@/lib/format";
import { SEGMENTS } from "@/lib/segments";
import { colors } from "@/lib/tokens";
import type { Country, CountryDetail, ExclusionSplit, Indicator } from "@/lib/types";
import { useIllustrative } from "@/lib/useIllustrative";
import type { Ranks } from "./CountryHero";

/* ---------- score tiles ---------- */

function ScoreRingTile({ label, score, color, rank, total }: { label: string; score: number; color: string; rank?: number; total?: number }) {
  return (
    <div className="tile flex items-center gap-4 p-[22px]">
      <RingGauge value={score / 100} color={color} size={86} inner={64} label={`${label} ${Math.round(score)} of 100`}>
        <span className="num text-2xl font-bold">{Math.round(score)}</span>
      </RingGauge>
      <div>
        <div className="text-[13px] text-fg-muted">{label}</div>
        <div className="mt-1 text-[13px]">{rank && total ? `Rank ${rank} of ${total}` : " "}</div>
      </div>
    </div>
  );
}

export function ScoreTiles({ d, ranks }: { d: CountryDetail; ranks: Ranks | undefined }) {
  const gap = d.green_score - d.access_score;
  const under = Math.round((d.predicted_access - d.actual_access) * 100);
  return (
    <section aria-label="Scores" className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-[18px]">
      <ScoreRingTile label="Access score" score={d.access_score} color={colors.blue} rank={ranks?.access} total={ranks?.total} />
      <ScoreRingTile label="Green readiness" score={d.green_score} color={colors.green} rank={ranks?.green} total={ranks?.total} />

      {gap > 0 ? (
        <div className="relative overflow-hidden rounded-tile bg-amber p-[22px] text-amber-ink">
          <div aria-hidden="true" className="absolute -right-[30px] -top-[30px] h-[110px] w-[110px] rounded-full border-[22px] border-amber-soft" />
          <div className="relative text-[13px] font-semibold">Gap score</div>
          <div className="num relative text-5xl font-bold leading-[1.1] tracking-[-0.03em]">{fmtSigned(gap)}</div>
          <div className="relative text-[13px] font-medium">
            {ranks ? (ranks.gap === 1 ? "Largest in the sample" : `${ordinal(ranks.gap)}-largest in the sample`) : " "}
          </div>
        </div>
      ) : (
        <div className="tile p-[22px]">
          <div className="text-[13px] text-fg-muted">Gap score</div>
          <div className="num text-5xl font-bold leading-[1.1] tracking-[-0.03em]">{fmtSigned(gap)}</div>
          <div className="text-[13px] text-fg-soft">Access is ahead of green readiness</div>
        </div>
      )}

      <div className="tile p-[22px]">
        <div className="text-[13px] text-fg-muted">Unbanked adults</div>
        <div className="num mt-1.5 text-[40px] font-bold tracking-[-0.02em]">{fmtPeople(d.unbanked_adults)}</div>
        <div className="text-[13px] text-fg-soft">{fmtPct(1 - d.actual_access)} of adults 15+</div>
      </div>

      <div className="tile p-[22px]">
        <div className="text-[13px] text-fg-muted">Account ownership: model vs actual</div>
        <div className="mt-3 flex flex-col gap-2">
          {[
            ["Model", d.predicted_access, colors.blue],
            ["Actual", d.actual_access, colors.amber.DEFAULT],
          ].map(([k, v, c]) => (
            <div key={k as string} className="flex items-center gap-2.5">
              <span className="w-[52px] text-xs text-fg-soft">{k as string}</span>
              <span className="h-3 flex-1 rounded-pill bg-track" aria-hidden="true">
                <span className="block h-3 rounded-pill" style={{ width: fmtPct(v as number), background: c as string }} />
              </span>
              <span className="num w-9 font-bold">{fmtPct(v as number)}</span>
            </div>
          ))}
        </div>
        <div className={`mt-2.5 text-xs font-semibold ${under > 0 ? "text-amber-light" : "text-mint"}`}>
          {under > 0 ? `${under} pts underserved` : under < 0 ? `${-under} pts above the model` : "In line with the model"}
        </div>
      </div>
    </section>
  );
}

/* ---------- indicator panels ---------- */

export function IndicatorPanel({
  title,
  score,
  color,
  chipBg,
  sub,
  items,
}: {
  title: string;
  score: number;
  color: string;
  chipBg: string;
  sub: string;
  items: Indicator[];
}) {
  return (
    <section className="card p-[26px]" aria-label={title}>
      <div className="flex items-center justify-between gap-2.5">
        <h2 className="h2">{title}</h2>
        <span className="num rounded-pill px-3.5 py-1.5 font-bold" style={{ background: chipBg, color }}>
          {Math.round(score)}
        </span>
      </div>
      <p className="sub mb-4">{sub}</p>
      <ul className="m-0 list-none p-0">
        {items.map((i) => (
          <li key={i.name} className="mt-2 rounded-row-lg bg-surface-2 px-3.5 py-3">
            <div className="flex justify-between gap-3">
              <span className="font-medium">{i.name}</span>
              <span className="num font-bold">{i.value}</span>
            </div>
            <div className="mt-2.5 h-2 rounded-pill bg-track" aria-hidden="true">
              <div className="h-2 rounded-pill" style={{ width: `${Math.max(0, Math.min(100, i.pct))}%`, background: color }} />
            </div>
            <div className="mt-1.5 text-[11px] text-fg-faint">{i.source}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- drivers + exclusion ---------- */

export function DriversPanel({ d }: { d: CountryDetail }) {
  const items = [...d.drivers].sort((a, b) => b.effect - a.effect).map((x) => ({ label: featureLabel(x.feature), effect: x.effect }));
  return (
    <section aria-label="Drivers of access" className="card p-[26px]">
      <h2 className="h2">What moves access here</h2>
      <p className="sub mb-[18px]">Average effect on predicted account ownership (SHAP, pts)</p>
      {items.length ? (
        <DivergingBars items={items} maxPts={30} labelWidth={160} barHeight={18} rowPad={7} />
      ) : (
        <p className="text-fg-soft">No driver breakdown for this country yet.</p>
      )}
      <div className="mt-3 flex gap-[18px] text-xs text-fg-soft">
        <span className="flex items-center gap-2">
          <LegendSwatch color={colors.blue} />
          Raises access
        </span>
        <span className="flex items-center gap-2">
          <LegendSwatch color={colors.amber.DEFAULT} />
          Lowers access
        </span>
      </div>
    </section>
  );
}

const SPLITS: { key: ExclusionSplit; label: string }[] = [
  { key: "gender", label: "Gender" },
  { key: "location", label: "Location" },
  { key: "income", label: "Income" },
];

export function ExclusionPanel({ d }: { d: CountryDetail }) {
  const available = SPLITS.filter((s) => (d.exclusion[s.key]?.length ?? 0) >= 2);
  const [chosen, setSplit] = useState<ExclusionSplit>(available[0]?.key ?? "gender");
  const split = available.some((s) => s.key === chosen) ? chosen : (available[0]?.key ?? chosen);
  const groups = d.exclusion[split] ?? [];
  const [a, b] = groups;
  const gapPts = a && b ? Math.round((a.value - b.value) * 100) : undefined;
  const barColors = [colors.blue, colors.amber.DEFAULT];

  return (
    <section aria-label="Who is left out" className="card flex flex-col p-[26px]">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="h2">Who is left out</h2>
        <div role="group" aria-label="Split by" className="pill-group">
          {available.map((s) => (
            <button key={s.key} type="button" className="pill-btn" aria-pressed={s.key === split} onClick={() => setSplit(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <p className="sub mb-[18px]">Account ownership, adults 15+</p>
      <div className="flex min-h-[210px] flex-1 items-end gap-[18px]">
        {groups.map((g, i) => (
          <div key={g.label} className="flex flex-1 flex-col items-stretch gap-2.5">
            <div className="num text-[32px] font-bold tracking-[-0.02em]">{Math.round(g.value * 100)}%</div>
            <div
              aria-hidden="true"
              className="rounded-[22px_22px_8px_8px] transition-[height] duration-500"
              style={{ height: Math.round(g.value * 240), background: barColors[i % 2] }}
            />
            <div className="font-semibold text-fg-bright">{g.label}</div>
          </div>
        ))}
      </div>
      {gapPts !== undefined && (
        <div className="mt-[18px] rounded-row-lg bg-amber-deep px-4 py-3.5 text-sm text-amber-text">
          <b className="num text-amber">{gapPts} pt</b> gap — the barrier to close for this group.
        </div>
      )}
    </section>
  );
}

/* ---------- opportunity ---------- */

/** Tint for the profiled country's own row, by segment (Green Gap matches the design). */
const SELF_ROW: Record<Country["quadrant"], string> = {
  green_gap: colors.quad.gap,
  leaders: colors.quad.leaders,
  access_led: colors.quad.access,
  lagging: colors.quad.lagging,
};

const PRODUCT_TILE = [
  { bg: colors.mint.DEFAULT, fg: colors.mint.ink },
  { bg: colors.amber.DEFAULT, fg: colors.amber.ink },
  { bg: colors.blue, fg: colors.mint.ink },
];

export function OpportunityPanel({ d }: { d: CountryDetail }) {
  const o = d.opportunity;
  if (!o) return null;
  return (
    <section aria-label="Where capital should go" className="relative overflow-hidden rounded-card bg-mint p-6 text-mint-ink sm:p-[34px]">
      <div aria-hidden="true" className="absolute -right-[90px] -top-[110px] h-[340px] w-[340px] rounded-full border-[56px] border-mint-soft" />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-[620px]">
          <div className="text-[13px] font-bold tracking-[0.06em]">OPPORTUNITY</div>
          <h2 className="mb-2.5 mt-2 font-display text-[30px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-4xl">
            Where capital should go in {d.name}
          </h2>
          <p className="m-0 text-[15px] leading-[1.55]">{o.summary}</p>
        </div>
        {o.green_ready_unbanked !== undefined && (
          <div className="rounded-tile bg-mint-ink px-[22px] py-[18px] text-fg">
            <div className="text-xs text-fg-muted">Green-ready, unbanked adults</div>
            <div className="num text-[42px] font-bold tracking-[-0.03em] text-mint">{fmtPeople(o.green_ready_unbanked)}</div>
          </div>
        )}
      </div>
      {o.products.length > 0 && (
        <ol className="relative m-0 mt-6 grid list-none grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5 p-0">
          {o.products.slice(0, 3).map((p, i) => (
            <li key={p.name} className="rounded-[22px] bg-mint-ink p-5 text-fg">
              <div
                aria-hidden="true"
                className="num flex h-10 w-10 items-center justify-center rounded-xl font-bold"
                style={{ background: PRODUCT_TILE[i]?.bg, color: PRODUCT_TILE[i]?.fg }}
              >
                0{i + 1}
              </div>
              <div className="mt-3.5 text-base font-semibold">{p.name}</div>
              <div className="mt-1.5 text-[13px] leading-normal text-fg-lead">{p.description}</div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/* ---------- peers ---------- */

const cell = "px-3.5 py-[13px]";

export function PeerTable({ d, countries }: { d: CountryDetail; countries: Country[] | undefined }) {
  const regional = countries?.filter((c) => c.region === d.region) ?? [];
  const pick = (f: (c: Country) => number | undefined) => median(regional.flatMap((c) => (f(c) === undefined ? [] : [f(c)!])));
  const rows = [
    { key: d.iso3, c: d as Country, self: true },
    ...d.peers.filter((p) => p.iso3 !== d.iso3).map((p) => ({ key: p.iso3, c: p, self: false })),
  ];
  const medianRow =
    regional.length > 1
      ? {
          name: `${d.region} median`,
          access: pick((c) => c.access_score),
          green: pick((c) => c.green_score),
          acct: pick((c) => c.account_ownership),
          borrow: pick((c) => c.borrowed_formal),
        }
      : undefined;
  const num = (v: number | undefined) => (v === undefined ? "—" : String(Math.round(v)));
  const illustrative = useIllustrative();
  // Hide columns no comparison row has data for (the API's list endpoint carries neither today).
  const others = rows.filter((r) => !r.self).map((r) => r.c);
  const showAcct = others.some((c) => c.account_ownership !== undefined) || medianRow?.acct !== undefined;
  const showBorrow = [d as Country, ...others].some((c) => c.borrowed_formal !== undefined);

  return (
    <section aria-label="Peer comparison" className="card p-[26px]">
      <h2 className="h2 mb-3.5">Peer comparison</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-separate border-spacing-x-0 border-spacing-y-1.5 text-sm">
          <thead>
            <tr className="text-left text-xs text-fg-muted">
              <th scope="col" className="px-3.5 py-1.5 font-medium">Country</th>
              <th scope="col" className="px-3.5 py-1.5 text-right font-medium">Access</th>
              <th scope="col" className="px-3.5 py-1.5 text-right font-medium">Green</th>
              {showAcct && <th scope="col" className="px-3.5 py-1.5 text-right font-medium">Account owners</th>}
              {showBorrow && <th scope="col" className="px-3.5 py-1.5 text-right font-medium">Borrowed formally</th>}
              <th scope="col" className="px-3.5 py-1.5 font-medium">Segment</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, c, self }) => {
              const bg = self ? SELF_ROW[c.quadrant] : colors.surface[2];
              const s = { background: bg };
              return (
                <tr key={key}>
                  <th scope="row" className={`${cell} rounded-l-row text-left font-semibold`} style={s}>
                    {c.name}
                  </th>
                  <td className={`${cell} num text-right font-semibold`} style={s}>{num(c.access_score)}</td>
                  <td className={`${cell} num text-right font-semibold`} style={s}>{num(c.green_score)}</td>
                  {showAcct && <td className={`${cell} num text-right font-semibold`} style={s}>{fmtPct(c.account_ownership)}</td>}
                  {showBorrow && <td className={`${cell} num text-right font-semibold`} style={s}>{fmtPct(c.borrowed_formal)}</td>}
                  <td className={`${cell} rounded-r-row font-semibold`} style={{ ...s, color: SEGMENTS[c.quadrant].chipFg }}>
                    {SEGMENTS[c.quadrant].label}
                  </td>
                </tr>
              );
            })}
            {medianRow && (
              <tr>
                <th scope="row" className={`${cell} rounded-l-row bg-[#0A1612] text-left font-semibold`}>{medianRow.name}</th>
                <td className={`${cell} num bg-[#0A1612] text-right font-semibold`}>{num(medianRow.access)}</td>
                <td className={`${cell} num bg-[#0A1612] text-right font-semibold`}>{num(medianRow.green)}</td>
                {showAcct && <td className={`${cell} num bg-[#0A1612] text-right font-semibold`}>{fmtPct(medianRow.acct)}</td>}
                {showBorrow && <td className={`${cell} num bg-[#0A1612] text-right font-semibold`}>{fmtPct(medianRow.borrow)}</td>}
                <td className={`${cell} rounded-r-row bg-[#0A1612] font-semibold text-fg-muted`}>—</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {illustrative && <p className="mb-0 mt-2.5 text-xs text-fg-faint">Illustrative data — replaced by model output.</p>}
    </section>
  );
}
