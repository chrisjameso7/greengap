"use client";

import { useState } from "react";
import { getCountries, getCountry, getMeta, isMock, scoreProfile } from "@/lib/api";
import { matchProducts } from "@/lib/products";
import { EXAMPLE_PROFILE, toScoreRequest, type ProfileForm } from "@/lib/profile";
import { useAsync } from "@/lib/useAsync";
import { ScoreForm } from "./ScoreForm";
import { LeverBanner, ProductCards, ScoreHero, WhyThisScore } from "./ScoreResult";

export function ScoreView() {
  const [form, setForm] = useState<ProfileForm>(EXAMPLE_PROFILE);
  const request = toScoreRequest(form);

  const countries = useAsync("countries", getCountries);
  const country = useAsync(`country:${form.economy}`, () => getCountry(form.economy));
  const score = useAsync(`score:${JSON.stringify(request)}`, () => scoreProfile(request));

  const result = score.data ?? score.latest;
  // The footnote is about the scorer, so it follows the model flag, not the data flag.
  const meta = useAsync("meta", getMeta);
  const demoModel = meta.data?.model_metrics.is_mock ?? true;
  const countryName =
    countries.data?.find((c) => c.iso3 === form.economy)?.name ?? country.latest?.name ?? form.economy;
  const average = country.data?.actual_access ?? (country.latest?.iso3 === form.economy ? country.latest.actual_access : undefined);

  return (
    <>
      <div className="px-2 pb-1.5 pt-2">
        <h1 className="m-0 font-display text-[40px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[48px]">Score a profile</h1>
        <p className="mb-0 mt-2.5 max-w-[640px] text-base leading-normal text-fg-lead">
          Describe a person or small business owner. The model returns how likely they are to have formal finance — and why. No
          collateral or credit history needed.
        </p>
      </div>

      <div className="flex flex-wrap items-stretch gap-[18px]">
        <ScoreForm
          value={form}
          onChange={setForm}
          onReset={() => setForm(EXAMPLE_PROFILE)}
          countries={countries.data}
          scorable={meta.data?.features.economies}
        />

        <section aria-label="Result" className="flex min-w-0 flex-[999_1_600px] flex-col gap-[18px]">
          <ScoreHero
            result={result}
            stale={score.loading}
            error={score.error}
            onRetry={score.reload}
            countryName={countryName}
            average={average}
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-[18px]">
            <WhyThisScore
              result={result}
              request={request}
              countryName={countryName}
              note={
                demoModel
                  ? undefined
                  : // The API's default SHAP reference profile (api/scoring.py); update if the backend changes it.
                    "Measured against a reference adult: 30, female, urban, secondary-educated, employed, middle income, with a phone and internet, in Nigeria."
              }
            />
            <ProductCards products={matchProducts(form)} />
          </div>
          <LeverBanner result={result} request={request} countryName={countryName} />
        </section>
      </div>

      <p className="m-0 px-2 text-xs text-fg-faint">
        {isMock
          ? "Illustrative scoring in this mockup; the live app calls the trained model. Not a credit decision."
          : demoModel
            ? "Scores come from the API’s baseline scorer until the trained model is loaded. Not a credit decision."
            : "Scores come from the trained access model. Not a credit decision."}
      </p>
    </>
  );
}
