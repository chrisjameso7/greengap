"use client";

import type { ReactNode } from "react";
import { AGE_GROUPS, EDUCATION, GENDERS, INCOME_GROUPS, WORK, type ProfileForm } from "@/lib/profile";
import type { Country } from "@/lib/types";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-xs font-medium text-fg-muted">
      {label}
      {children}
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-row-lg bg-surface-2 px-4 py-3.5 font-medium">
      {label}
      <input type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function ScoreForm({
  value,
  onChange,
  onReset,
  countries,
  scorable,
}: {
  value: ProfileForm;
  onChange: (next: ProfileForm) => void;
  onReset: () => void;
  countries: Country[] | undefined;
  /** ISO3 codes the API can score (meta.features.economies). Undefined = no restriction. */
  scorable?: string[];
}) {
  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => onChange({ ...value, [k]: v });
  const options = countries
    ? countries.filter((c) => !scorable || scorable.includes(c.iso3)).sort((a, b) => a.name.localeCompare(b.name))
    : [{ iso3: value.economy, name: value.economy }];

  return (
    <form
      aria-label="Profile"
      onSubmit={(e) => e.preventDefault()}
      className="card flex flex-[1_1_360px] flex-col gap-4 p-[26px]"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="h2">Profile</h2>
        <button type="button" onClick={onReset} className="btn-ghost min-h-[38px] px-3.5 py-[9px] text-xs">
          Load example
        </button>
      </div>

      <Field label="Country">
        <select
          className="select-field"
          value={value.economy}
          disabled={!countries}
          onChange={(e) => set("economy", e.target.value)}
        >
          {options.map((c) => (
            <option key={c.iso3} value={c.iso3}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        <Field label="Age group">
          <select className="select-field" value={value.age} onChange={(e) => set("age", e.target.value as ProfileForm["age"])}>
            {AGE_GROUPS.map((g) => (
              <option key={g.label}>{g.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Gender">
          <select className="select-field" value={value.gender} onChange={(e) => set("gender", e.target.value as ProfileForm["gender"])}>
            {GENDERS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Education">
          <select
            className="select-field"
            value={value.education}
            onChange={(e) => set("education", e.target.value as ProfileForm["education"])}
          >
            {EDUCATION.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Income group">
          <select className="select-field" value={value.income} onChange={(e) => set("income", e.target.value as ProfileForm["income"])}>
            {INCOME_GROUPS.map((g) => (
              <option key={g.label}>{g.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Work">
          <select className="select-field" value={value.work} onChange={(e) => set("work", e.target.value as ProfileForm["work"])}>
            {WORK.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Location">
          <select className="select-field" value={value.urban ? "urban" : "rural"} onChange={(e) => set("urban", e.target.value === "urban")}>
            <option value="rural">Rural</option>
            <option value="urban">Urban</option>
          </select>
        </Field>
      </div>

      <div className="mt-1 flex flex-col gap-2">
        <Toggle label="Owns a mobile phone" checked={value.phone} onChange={(v) => set("phone", v)} />
        <Toggle label="Uses the internet" checked={value.internet} onChange={(v) => set("internet", v)} />
      </div>

      <div className="num mt-auto rounded-[14px] border border-dashed border-border-strong px-3.5 py-3 text-xs text-fg-faint">
        POST /api/score → probability, band, top_factors
      </div>
    </form>
  );
}
