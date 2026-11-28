"use client";

import Link from "next/link";
import { RingGauge } from "@/components/charts/RingGauge";
import { Async, IllustrativeBadge, Skeleton } from "@/components/ui/states";
import { getMeta, isMock } from "@/lib/api";
import { featureLabel, fmtPeople } from "@/lib/format";
import { QUADRANTS, SEGMENTS } from "@/lib/segments";
import { colors } from "@/lib/tokens";
import type { Meta, Quadrant } from "@/lib/types";
import { useAsync } from "@/lib/useAsync";

const SOURCES = [
  { name: "Global Findex", feeds: "Account ownership, formal borrowing, mobile money accounts", score: "Access", color: colors.blue },
  { name: "IMF Financial Access Survey", feeds: "Access points, e.g. mobile money agents per 100k adults", score: "Access", color: colors.blue },
  { name: "World Bank Enterprise Surveys", feeds: "Firms with energy-management measures and environmental targets", score: "Green", color: colors.green },
  { name: "World Bank WDI", feeds: "Renewable share of energy use, CO2 per $ of GDP", score: "Green", color: colors.green },
  { name: "Natural Earth", feeds: "Country boundaries for the maps", score: "Maps", color: colors.fg.muted },
];

const QUAD_TEXT: Record<Quadrant, string> = {
  green_gap: "Green readiness ≥ 50, access < 50. Green-ready but shut out of formal finance — the gap GreenGap is built to find.",
  leaders: "Both scores ≥ 50. Finance and green practice are already moving together.",
  access_led: "Access ≥ 50, green readiness < 50. Finance reaches people; firms trail on green practice.",
  lagging: "Both scores < 50. Basic access and basic green readiness come first.",
};

const LIMITS = [
  "Survey-based indicators are published with a lag and carry sampling error, so a score describes the latest survey year, not today.",
  "Country scores are averages. They hide large gaps inside a country — by gender, location and income — which the country profile shows separately.",
  "The split at 50 is a reading convention, not a threshold found in the data. Countries near 50 sit close to two segments.",
  "Green readiness is measured mostly at firm level, while access is measured for adults. The gap compares two populations, not one.",
  "The access model and its SHAP drivers describe associations in survey data. They do not prove that changing one answer causes the change shown.",
  "A profile score is a likelihood of having formal finance today. It is not a credit decision and must not be used as one.",
];

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card p-[26px] ${className}`}>{children}</section>;
}

function Weights({ title, weights, color }: { title: string; weights: Record<string, number>; color: string }) {
  const entries = Object.entries(weights);
  const total = entries.reduce((s, [, w]) => s + w, 0) || 1;
  return (
    <div>
      <h3 className="m-0 text-[13px] font-medium text-fg-muted">{title}</h3>
      <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
        {entries.map(([name, w]) => {
          const share = w / total;
          return (
            <li key={name} className="rounded-row bg-surface-2 px-3.5 py-3">
              <div className="flex justify-between gap-3">
                <span className="font-medium">{name}</span>
                <span className="num font-bold">{Math.round(share * 100)}%</span>
              </div>
              <div className="mt-2 h-1.5 rounded-pill bg-track" aria-hidden="true">
                <div className="h-1.5 rounded-pill" style={{ width: `${share * 100}%`, background: color }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ModelCard({ meta }: { meta: Meta }) {
  const { auc, f1 } = meta.model_metrics;
  return (
    <>
      <div className="flex flex-wrap items-center gap-6">
        {[
          ["AUC", auc, colors.mint.DEFAULT],
          ["F1", f1, colors.blue],
        ].map(([k, v, c]) => (
          <div key={k as string} className="flex items-center gap-4">
            <RingGauge value={v as number} color={c as string} size={96} inner={72} label={`${k} ${(v as number).toFixed(2)}`}>
              <span className="num text-xl font-bold">{(v as number).toFixed(2).replace(/^0/, "")}</span>
            </RingGauge>
            <div>
              <div className="text-[13px] text-fg-muted">{k as string}</div>
              <div className="text-[13px] text-fg-bright">{k === "AUC" ? "Ranking quality" : "Precision–recall balance"}</div>
            </div>
          </div>
        ))}
      </div>
      <dl className="m-0 mt-5 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5">
        {meta.model_name && (
          <div className="rounded-row bg-surface-2 px-4 py-3">
            <dt className="text-xs text-fg-muted">Model</dt>
            <dd className="num m-0 text-lg font-bold">{meta.model_name}</dd>
          </div>
        )}
        {meta.test_n !== undefined && (
          <div className="rounded-row bg-surface-2 px-4 py-3">
            <dt className="text-xs text-fg-muted">Held-out test set</dt>
            <dd className="num m-0 text-lg font-bold">{fmtPeople(meta.test_n)} adults</dd>
          </div>
        )}
        <div className="rounded-row bg-surface-2 px-4 py-3">
          <dt className="text-xs text-fg-muted">Inputs</dt>
          <dd className="num m-0 text-lg font-bold">{meta.features.length} features</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        {meta.features.map((f) => (
          <span key={f} className="rounded-pill bg-mint-wash px-3 py-1.5 text-xs font-semibold text-fg-bright">
            {featureLabel(f)}
          </span>
        ))}
      </div>
    </>
  );
}

export function MethodView() {
  const meta = useAsync("meta", getMeta);

  return (
    <>
      <div className="relative overflow-hidden rounded-card border border-border bg-surface px-6 py-9 sm:px-11 sm:py-10">
        <div aria-hidden="true" className="absolute -right-[120px] -top-[140px] h-[380px] w-[380px] rounded-full border-[56px] border-decor-ring" />
        <div className="relative flex max-w-[720px] flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-pill bg-mint-wash px-3 py-1.5 text-xs font-semibold text-mint">Methodology</span>
            <IllustrativeBadge />
          </div>
          <h1 className="m-0 font-display text-[40px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[54px]">
            How GreenGap is built
          </h1>
          <p className="m-0 text-[17px] leading-[1.55] text-fg-lead">
            Two country scores, one gap, and a model that explains access for a single person. Here is what goes into each, and
            what they can’t tell you.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-[18px]">
        <Card>
          <div className="flex items-center justify-between gap-2.5">
            <h2 className="h2">Access to formal finance</h2>
            <span className="num rounded-pill bg-chip-access-bg px-3.5 py-1.5 font-bold text-blue">0–100</span>
          </div>
          <p className="mb-0 mt-3 leading-relaxed text-fg-soft">
            Built from Global Findex account ownership, formal borrowing and mobile money use, plus access points from the IMF
            Financial Access Survey. Each indicator is placed between the sample’s lowest and highest value, then the indicators
            are combined with the weights below.
          </p>
        </Card>
        <Card>
          <div className="flex items-center justify-between gap-2.5">
            <h2 className="h2">Green readiness</h2>
            <span className="num rounded-pill bg-chip-leaders-bg px-3.5 py-1.5 font-bold text-green">0–100</span>
          </div>
          <p className="mb-0 mt-3 leading-relaxed text-fg-soft">
            How sustainable and resource-efficient businesses are: firms with energy-management measures and environmental targets
            (World Bank Enterprise Surveys), the renewable share of energy use, and CO2 per dollar of GDP, where lower intensity
            scores higher.
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="h2">The gap and the four segments</h2>
        <p className="sub mb-5">
          Gap score = green readiness − access. Plotting one against the other, split at 50, gives four segments.
        </p>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3 p-0">
          {QUADRANTS.map((q) => (
            <li key={q} className="rounded-tile bg-surface-2 p-5">
              <span
                className="inline-block rounded-pill px-3 py-1 text-xs font-bold"
                style={{ background: SEGMENTS[q].chipBg, color: SEGMENTS[q].chipFg }}
              >
                {SEGMENTS[q].label}
              </span>
              <p className="mb-0 mt-3 text-[13px] leading-normal text-fg-soft">{QUAD_TEXT[q]}</p>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-[18px]">
        <Card>
          <h2 className="h2">Access model</h2>
          <p className="sub mb-5">
            Predicts one adult’s likelihood of having formal finance from the answers in{" "}
            <Link href="/score" className="link">
              Score a profile
            </Link>
            . SHAP values explain how much each answer moves the prediction.
          </p>
          <Async
            state={meta}
            label="Loading model metrics"
            skeleton={
              <div className="flex gap-6">
                <Skeleton className="h-24 w-24 !rounded-full" />
                <Skeleton className="h-24 w-24 !rounded-full" />
              </div>
            }
          >
            {(m) => <ModelCard meta={m} />}
          </Async>
        </Card>
        <Card>
          <h2 className="h2">Index weights</h2>
          <p className="sub mb-5">How much each indicator counts inside its score{isMock ? " (placeholder weights)" : ""}</p>
          <Async
            state={meta}
            label="Loading index weights"
            skeleton={Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="mb-2 h-[52px]" />
            ))}
          >
            {(m) => (
              <div className="flex flex-col gap-5">
                <Weights title="Access to formal finance" weights={m.index_weights.access} color={colors.blue} />
                <Weights title="Green readiness" weights={m.index_weights.green} color={colors.green} />
              </div>
            )}
          </Async>
        </Card>
      </div>

      <Card>
        <h2 className="h2">Data sources</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] border-separate border-spacing-x-0 border-spacing-y-1.5 text-sm">
            <thead>
              <tr className="text-left text-xs text-fg-muted">
                <th scope="col" className="px-3.5 py-1.5 font-medium">Source</th>
                <th scope="col" className="px-3.5 py-1.5 font-medium">What it provides</th>
                <th scope="col" className="px-3.5 py-1.5 font-medium">Used in</th>
              </tr>
            </thead>
            <tbody>
              {SOURCES.map((s) => (
                <tr key={s.name}>
                  <th scope="row" className="rounded-l-row bg-surface-2 px-3.5 py-3 text-left font-semibold">{s.name}</th>
                  <td className="bg-surface-2 px-3.5 py-3 text-fg-soft">{s.feeds}</td>
                  <td className="rounded-r-row bg-surface-2 px-3.5 py-3 font-semibold" style={{ color: s.color }}>
                    {s.score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <section aria-label="Limitations" className="relative overflow-hidden rounded-card bg-amber p-6 text-amber-ink sm:p-[34px]">
        <div aria-hidden="true" className="absolute -bottom-[90px] -right-[90px] h-[300px] w-[300px] rounded-full border-[48px] border-amber-soft" />
        <div className="relative text-[13px] font-bold tracking-[0.06em]">LIMITATIONS</div>
        <h2 className="relative mb-5 mt-2 font-display text-[30px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-4xl">
          What these scores can’t tell you
        </h2>
        <ol className="relative m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-3 p-0">
          {isMock && (
            <li className="rounded-[22px] bg-amber-ink p-5 text-[13px] leading-normal text-fg-lead">
              <span className="block text-base font-semibold text-fg">Illustrative data</span>
              This build runs on sample data from the design. Figures are placeholders until the trained model and indices are
              connected.
            </li>
          )}
          {LIMITS.map((l) => (
            <li key={l} className="rounded-[22px] bg-amber-ink p-5 text-[13px] leading-normal text-fg-lead">
              {l}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
