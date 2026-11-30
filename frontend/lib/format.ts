/** Adults → "64.1M" / "1.2B" / "950k". */
export function fmtPeople(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`;
  return String(Math.round(n));
}

/** 0–1 share → "45%". */
export function fmtPct(share: number | undefined, digits = 0): string {
  if (share === undefined || !Number.isFinite(share)) return "—";
  return `${(share * 100).toFixed(digits)}%`;
}

/** Signed integer, e.g. +26 / −5 (uses a true minus sign). */
export function fmtSigned(n: number): string {
  const r = Math.round(n);
  if (r > 0) return `+${r}`;
  if (r < 0) return `−${Math.abs(r)}`;
  return "0";
}

/** 0–1 effect → signed percentage points, e.g. 0.12 → "+12". */
export function fmtPts(effect: number): string {
  return fmtSigned(effect * 100);
}

/** 1 → "1st", 2 → "2nd" … */
export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

export function median(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

const FEATURE_LABELS: Record<string, string> = {
  has_mobile: "Mobile phone",
  has_internet: "Internet use",
  urban: "Urban",
  rural: "Rural",
  gender: "Gender",
  economy: "Economy",
  female: "Female",
  male: "Male",
  education: "Education",
  income_quintile: "Income group",
  employed: "Employment",
  age: "Age",
};

/**
 * Labels for country-level drivers (mean SHAP per feature). The sign carries the direction,
 * so the label names the factor neutrally ("Internet access −14" = it lowers access here).
 */
const DRIVER_LABELS: Record<string, string> = {
  economy: "Country context",
  age: "Age",
  gender: "Gender",
  education: "Education",
  income_quintile: "Income level",
  employed: "Employment",
  urban: "Urban or rural location",
  has_mobile: "Mobile phone ownership",
  has_internet: "Internet access",
};

/** Label for a country driver: known feature codes get neutral names; free-text labels pass through. */
export function driverLabel(feature: string): string {
  return DRIVER_LABELS[feature] ?? featureLabel(feature);
}

/** Human label for a model feature. Unknown codes are de-snake-cased. */
export function featureLabel(feature: string): string {
  const known = FEATURE_LABELS[feature];
  if (known) return known;
  const t = feature.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
