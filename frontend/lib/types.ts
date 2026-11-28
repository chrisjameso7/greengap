/**
 * GreenGap API contract.
 *
 *   GET  /api/countries          -> Country[]
 *   GET  /api/countries/{iso3}   -> CountryDetail
 *   POST /api/score              -> ScoreResponse   (body: ScoreRequest)
 *   GET  /api/meta               -> Meta
 *
 * Units
 *   - access_score, green_score: index 0–100.
 *   - Shares and probabilities (actual_access, predicted_access, exclusion values,
 *     account_ownership, borrowed_formal, probability): 0–1. The client also accepts
 *     0–100 and converts it (see lib/api.ts), but 0–1 is the contract.
 *   - Driver / factor `effect`: change in probability on the same 0–1 scale
 *     (0.12 = +12 percentage points). The UI shows it as "pts".
 *   - unbanked_adults: absolute number of adults (15+) without an account.
 *
 * Fields marked "optional extension" are not in the core contract. The UI uses them
 * when present and degrades gracefully (hides or shows "—") when they are missing.
 */

export type Quadrant = "green_gap" | "leaders" | "access_led" | "lagging";

export interface Country {
  iso3: string;
  name: string;
  region: string;
  access_score: number;
  green_score: number;
  /** May be omitted by the API; the client derives it (split at 50). */
  quadrant: Quadrant;
  unbanked_adults: number;
  /** Optional extension: World Bank income group, e.g. "Lower-middle income". */
  income_group?: string;
  /** Optional extension: share of adults with an account (0–1). */
  account_ownership?: number;
  /** Optional extension: share of adults who borrowed from a formal lender (0–1). */
  borrowed_formal?: number;
}

export interface Indicator {
  name: string;
  /** Display value as published, e.g. "45%", 612 or "0.18". */
  value: number | string;
  /** Position between the sample low and high, 0–100. */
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
  drivers: Driver[];
  exclusion: Record<ExclusionSplit, ExclusionGroup[]>;
  peers: Country[];
  /** Optional extension: narrative for the "Where capital should go" panel. */
  opportunity?: {
    summary: string;
    green_ready_unbanked?: number;
    products: OpportunityProduct[];
  };
}

export type Gender = "female" | "male";
export type Education = "primary" | "secondary" | "tertiary";
export type Employment = "self_employed" | "employed" | "not_working";

export interface ScoreRequest {
  /** ISO3 code of the economy. */
  economy: string;
  /** Age in years. */
  age: number;
  gender: Gender;
  education: Education;
  /** Within-economy income quintile, 1 (poorest) – 5 (richest). */
  income_quintile: 1 | 2 | 3 | 4 | 5;
  employed: Employment;
  urban: boolean;
  has_mobile: boolean;
  has_internet: boolean;
}

export type Band = "low" | "medium" | "high";

export interface ScoreResponse {
  probability: number;
  band: Band;
  top_factors: Driver[];
}

export interface Meta {
  features: string[];
  model_metrics: { auc: number; f1: number };
  /** Weight of each indicator inside the two indices, e.g. { access: { "Account ownership": 0.25, … } }. */
  index_weights: { access: Record<string, number>; green: Record<string, number> };
  /** Optional extension: e.g. "LightGBM". */
  model_name?: string;
  /** Optional extension: number of adults in the held-out test set. */
  test_n?: number;
  /** Optional extension: headline figures for the Overview that need time series or pooled models. */
  summary?: {
    account_ownership_change?: { pts: number; since: number };
    biggest_lever?: { title: string; note: string };
  };
}
