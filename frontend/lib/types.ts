/**
 * Types the UI works with. They follow the FastAPI backend's contract
 * (docs/API_CONTRACT.md on the greengap-backend branch); lib/api.ts adapts the raw
 * responses into these shapes, so pages never deal with wire formats.
 *
 *   GET  /api/countries          -> Country[]
 *   GET  /api/countries/{iso3}   -> CountryDetail
 *   POST /api/score              -> ScoreResponse   (body: ScoreRequest, sent as-is)
 *   GET  /api/meta               -> Meta
 *   GET  /api/health             -> Health
 *
 * Units inside the UI
 *   - access_score, green_score: index 0–100.
 *   - Shares and probabilities (actual_access, predicted_access, exclusion values,
 *     account_ownership, borrowed_formal, probability): 0–1. The backend sends these
 *     percentages on 0–100 (probability excepted); lib/api.ts always divides them by 100.
 *   - Driver / factor `effect`: change in probability, 0–1 scale (0.12 = +12 pts).
 *   - unbanked_adults: absolute number of adults (15+) without an account.
 *
 * Fields marked "optional" are not served by the backend today (or only by the mocks).
 * The UI uses them when present and hides the related panel when they are missing.
 */

/** Internal segment codes. The backend's labels map onto these in lib/api.ts. */
export type Quadrant = "green_gap" | "leaders" | "access_led" | "lagging";

export interface Country {
  iso3: string;
  name: string;
  region: string;
  access_score: number;
  green_score: number;
  quadrant: Quadrant;
  unbanked_adults: number;
  /** Optional: World Bank income group, e.g. "Lower-middle income". */
  income_group?: string;
  /** Optional: share of adults with an account (0–1). On details it comes from the indicators. */
  account_ownership?: number;
  /** Optional: share of adults who borrowed from a formal lender (0–1). */
  borrowed_formal?: number;
}

export interface Indicator {
  name: string;
  /** Display value, e.g. "45%", 612 or "0.18". */
  value: number | string;
  /** Position between the sample low and high, 0–100 (higher is better). */
  pct: number;
  source: string;
}

export interface Driver {
  feature: string;
  effect: number;
}

export interface ExclusionGroup {
  label: string;
  value: number;
}

export type ExclusionSplit = "gender" | "location" | "income";

export interface OpportunityProduct {
  name: string;
  description: string;
}

export interface CountryDetail extends Country {
  indicators: { access: Indicator[]; green: Indicator[] };
  predicted_access: number;
  actual_access: number;
  /** Optional: country-level SHAP drivers. Empty when the API has none. */
  drivers: Driver[];
  /** Optional: account ownership by group. Empty arrays when the API has none. */
  exclusion: Record<ExclusionSplit, ExclusionGroup[]>;
  /** Comparison countries. Derived on the client when the API sends none. */
  peers: Country[];
  /** Backend's actionable country takeaway. */
  unlock_insight?: string;
  /** Optional: richer "Where capital should go" content. Built from unlock_insight + green_ready_unbanked in live mode. */
  opportunity?: {
    summary: string;
    green_ready_unbanked?: number;
    products: OpportunityProduct[];
  };
}

export type Gender = "female" | "male";
export type Education = "primary_or_less" | "secondary" | "tertiary";

/** Body of POST /api/score. The backend forbids extra fields. */
export interface ScoreRequest {
  /** Uppercase ISO3 code from meta.features.economies. */
  economy: string;
  /** Age in years, 15–120. */
  age: number;
  gender: Gender;
  education: Education;
  /** Within-economy income quintile, 1 (poorest) – 5 (richest). */
  income_quintile: 1 | 2 | 3 | 4 | 5;
  employed: boolean;
  urban: boolean;
  has_mobile: boolean;
  has_internet: boolean;
}

export type Band = "low" | "medium" | "high";

export interface ScoreResponse {
  probability: number;
  band: Band;
  /** Feature codes (keys of ScoreRequest) with signed effects in probability units. */
  top_factors: Driver[];
}

export interface Meta {
  features: {
    economies: string[];
    education: Education[];
    gender: Gender[];
    income_quintile: number[];
  };
  model_metrics: {
    model_type: string;
    auc: number;
    f1: number;
    /** True while the metrics are placeholders (no trained model artifact loaded). */
    is_mock: boolean;
    /** Held-out test size (adults), when the model artifact supplies it. */
    test_n?: number;
  };
  /** Whether the country figures are synthetic demo data or verified real extracts. */
  data_status?: "synthetic" | "real";
  /** Scores at or above these are "high"; the quadrant chart's dividers sit here. */
  quadrant_thresholds?: { access: number; green_readiness: number };
  /** Weight of each component inside the two indices, keyed by component code. */
  index_weights: { access: Record<string, number>; green_readiness: Record<string, number> };
  /** Optional: headline figures for the Overview (mocks only today). */
  summary?: {
    account_ownership_change?: { pts: number; since: number };
    biggest_lever?: { title: string; note: string };
  };
}

export interface Health {
  status: "ok";
  model_loaded: boolean;
}
