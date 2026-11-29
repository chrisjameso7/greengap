/**
 * The only data access point for the UI.
 *
 * Mode is chosen by env (see lib/config.ts):
 *   - NEXT_PUBLIC_API_URL unset, or NEXT_PUBLIC_USE_MOCKS=true  →  lib/mocks
 *   - otherwise                                                →  `${NEXT_PUBLIC_API_URL}/api/...`
 *
 * Every response goes through an adapter below, so pages can rely on lib/types.ts
 * whatever the wire format. The adapters follow the FastAPI backend
 * (greengap-backend branch, docs/API_CONTRACT.md):
 *   - quadrant labels ("Green Gap", "Green Leaders", "Access First", "Emerging Base") → codes
 *   - flat `indicators` dict ({ account_ownership_pct, …, *_normalized }) → two indicator panels
 *   - access percentages 0–100 → shares 0–1
 *   - `unlock_insight` → the "Where capital should go" panel
 */
import { API_URL, USE_MOCKS } from "./config";
import { median } from "./format";
import { computeQuadrant } from "./segments";
import type { Country, CountryDetail, Health, Indicator, Meta, Quadrant, ScoreRequest, ScoreResponse } from "./types";
import type { World } from "./world";

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const isMock = USE_MOCKS;

/* ---------- transport ---------- */

function errorMessage(status: number, body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  // FastAPI 422: [{ loc: ["body", "education"], msg: "Input should be …" }, …]
  if (Array.isArray(detail)) {
    const parts = detail.map((d: { loc?: unknown[]; msg?: string }) => {
      const field = Array.isArray(d.loc) ? d.loc.filter((x) => x !== "body").join(".") : "";
      return field ? `${field}: ${d.msg}` : (d.msg ?? "");
    });
    return `The API rejected the request (${parts.join("; ")})`;
  }
  return `Request failed (${status})`;
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers },
    });
  } catch {
    throw new ApiError("Could not reach the GreenGap API. Check your connection and try again.");
  }
  if (!res.ok) {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(errorMessage(res.status, body), res.status);
  }
  return (await res.json()) as T;
}

async function mocks() {
  return (await import("./mocks")).mockApi;
}

async function viaMock<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const { MockNotFound } = await import("./mocks");
    if (e instanceof MockNotFound) throw new ApiError(e.message, 404);
    throw e;
  }
}

/* ---------- adapters ---------- */

/**
 * Percentages → 0–1 shares. The backend always sends 0–100 (its contract says to divide
 * by 100 even for values at or below 1); the mocks already hold 0–1 shares.
 */
function share(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return NaN;
  return USE_MOCKS ? n : n / 100;
}
const optShare = (v: unknown) => (v === undefined || v === null ? undefined : share(v));

const QUADRANT_ALIASES: Record<string, Quadrant> = {
  green_gap: "green_gap",
  "green gap": "green_gap",
  leaders: "leaders",
  "green leaders": "leaders",
  access_led: "access_led",
  "access-led": "access_led",
  "access led": "access_led",
  "access first": "access_led",
  lagging: "lagging",
  "emerging base": "lagging",
};

function toQuadrant(raw: unknown, access: number, green: number): Quadrant {
  if (typeof raw === "string") {
    const q = QUADRANT_ALIASES[raw.trim().toLowerCase()];
    if (q) return q;
  }
  return computeQuadrant(access, green);
}

type RawCountry = Omit<Country, "quadrant"> & { quadrant?: unknown };

export function normalizeCountry(c: RawCountry): Country {
  const access = Number(c.access_score);
  const green = Number(c.green_score);
  return {
    ...c,
    access_score: access,
    green_score: green,
    unbanked_adults: Number(c.unbanked_adults),
    quadrant: toQuadrant(c.quadrant, access, green),
    account_ownership: optShare(c.account_ownership),
    borrowed_formal: optShare(c.borrowed_formal),
  };
}

interface IndicatorDef {
  key: string;
  name: string;
  source: string;
  format: (v: number) => string | number;
}
const pctFmt = (v: number) => `${Math.round(v)}%`;
const countFmt = (v: number) => Math.round(v);

/** Backend indicator keys → panel rows. `${key}_normalized` gives the bar position. */
const ACCESS_INDICATORS: IndicatorDef[] = [
  { key: "account_ownership_pct", name: "Account ownership", source: "Global Findex", format: pctFmt },
  { key: "borrowed_formal_pct", name: "Borrowed from a formal lender", source: "Global Findex", format: pctFmt },
  { key: "mobile_money_pct", name: "Mobile money account", source: "Global Findex", format: pctFmt },
  { key: "branches_per_100k", name: "Bank branches / 100k adults", source: "IMF Financial Access Survey", format: countFmt },
  { key: "mobile_agents_per_100k", name: "Mobile money agents / 100k adults", source: "IMF Financial Access Survey", format: countFmt },
  { key: "sme_loan_access_pct", name: "SMEs with access to a loan", source: "WB Enterprise Surveys", format: pctFmt },
];
const GREEN_INDICATORS: IndicatorDef[] = [
  { key: "firms_energy_mgmt_pct", name: "Firms with energy-management measures", source: "WB Enterprise Surveys", format: pctFmt },
  { key: "renewable_energy_pct", name: "Renewable share of energy use", source: "World Bank WDI", format: pctFmt },
  { key: "co2_per_gdp", name: "CO2 per $ of GDP", source: "World Bank WDI", format: (v) => v.toFixed(2) },
];

function panelFromDict(dict: Record<string, number>, defs: IndicatorDef[]): Indicator[] {
  return defs.flatMap((d) => {
    const v = dict[d.key];
    if (typeof v !== "number" || !Number.isFinite(v)) return [];
    // Rows need the normalised position for their bar; skip any indicator the API doesn't scale.
    const norm = dict[`${d.key}_normalized`];
    if (typeof norm !== "number") return [];
    return [{ name: d.name, value: d.format(v), pct: norm, source: d.source }];
  });
}

type RawIndicators = CountryDetail["indicators"] | Record<string, number> | undefined;

function adaptIndicators(raw: RawIndicators): { panels: CountryDetail["indicators"]; account?: number } {
  if (!raw) return { panels: { access: [], green: [] } };
  if ("access" in raw && Array.isArray(raw.access)) {
    const r = raw as CountryDetail["indicators"];
    return { panels: { access: r.access, green: r.green ?? [] } };
  }
  const dict = raw as Record<string, number>;
  return {
    panels: { access: panelFromDict(dict, ACCESS_INDICATORS), green: panelFromDict(dict, GREEN_INDICATORS) },
    account: optShare(dict.account_ownership_pct),
  };
}

type RawDetail = Omit<CountryDetail, "quadrant" | "peers" | "indicators" | "drivers" | "exclusion"> & {
  quadrant?: unknown;
  green_ready_unbanked?: number;
  peers?: RawCountry[];
  indicators?: RawIndicators;
  drivers?: CountryDetail["drivers"];
  exclusion?: Partial<CountryDetail["exclusion"]>;
};

function normalizeDetail(d: RawDetail): CountryDetail {
  const ex = d.exclusion ?? {};
  const fix = (g: { label: string; value: number }[] = []) => g.map((x) => ({ ...x, value: share(x.value) }));
  const { panels, account } = adaptIndicators(d.indicators);
  const base = normalizeCountry(d);
  return {
    ...d,
    ...base,
    account_ownership: base.account_ownership ?? account,
    indicators: panels,
    predicted_access: share(d.predicted_access),
    actual_access: share(d.actual_access),
    drivers: d.drivers ?? [],
    exclusion: { gender: fix(ex.gender), location: fix(ex.location), income: fix(ex.income) },
    peers: (d.peers ?? []).map(normalizeCountry),
    opportunity:
      d.opportunity ??
      (d.unlock_insight ? { summary: d.unlock_insight, green_ready_unbanked: d.green_ready_unbanked, products: [] } : undefined),
  };
}

/** Bands as defined by the backend: low < 0.35 ≤ medium < 0.70 ≤ high. */
export function bandOf(p: number): ScoreResponse["band"] {
  return p < 0.35 ? "low" : p < 0.7 ? "medium" : "high";
}

function normalizeScore(s: ScoreResponse): ScoreResponse {
  // Unlike the percentage fields, `probability` is already 0–1 in both the API and the mocks.
  const p = Number(s.probability);
  const probability = Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : NaN;
  return { probability, band: s.band ?? bandOf(probability), top_factors: s.top_factors ?? [] };
}

/* ---------- public API ---------- */

export async function getCountries(): Promise<Country[]> {
  const raw = USE_MOCKS ? await viaMock(async () => (await mocks()).countries()) : await http<RawCountry[]>("/api/countries");
  return raw.map(normalizeCountry);
}

export async function getCountry(iso3: string): Promise<CountryDetail> {
  const code = encodeURIComponent(iso3.toUpperCase());
  const raw = USE_MOCKS
    ? await viaMock(async () => (await mocks()).country(code))
    : await http<RawDetail>(`/api/countries/${code}`);
  return normalizeDetail(raw);
}

export async function scoreProfile(body: ScoreRequest): Promise<ScoreResponse> {
  const raw = USE_MOCKS
    ? await viaMock(async () => (await mocks()).score(body))
    : await http<ScoreResponse>("/api/score", { method: "POST", body: JSON.stringify(body) });
  return normalizeScore(raw);
}

let metaPromise: Promise<Meta> | null = null;

/** Model metrics, form options and index weights. Cached for the session (nav and pages share it). */
export function getMeta(): Promise<Meta> {
  metaPromise ??= (USE_MOCKS ? viaMock(async () => (await mocks()).meta()) : http<Meta>("/api/meta")).catch((e: unknown) => {
    metaPromise = null;
    throw e;
  });
  return metaPromise;
}

export async function getHealth(): Promise<Health> {
  return USE_MOCKS ? { status: "ok", model_loaded: false } : http<Health>("/api/health");
}

/**
 * Where the quadrant chart splits the axes: meta.quadrant_thresholds when the API sends
 * them (the backend's medians; 50 / 50 in the mocks), else the medians of the country list.
 */
export function quadrantSplit(countries: Country[], meta?: Meta): { access: number; green: number; label: string } {
  const t = meta?.quadrant_thresholds;
  const access = t?.access ?? (USE_MOCKS ? 50 : (median(countries.map((c) => c.access_score)) ?? 50));
  const green = t?.green_readiness ?? (USE_MOCKS ? 50 : (median(countries.map((c) => c.green_score)) ?? 50));
  const at50 = Math.abs(access - 50) < 0.05 && Math.abs(green - 50) < 0.05;
  return { access, green, label: at50 ? "split at 50" : "split at the medians" };
}

/* ---------- static assets ---------- */

let worldPromise: Promise<World> | null = null;

/** The pre-projected world map (public/data/world.json). Cached for the session. */
export function getWorld(): Promise<World> {
  worldPromise ??= fetch("/data/world.json")
    .then((r) => {
      if (!r.ok) throw new ApiError("Could not load the world map.", r.status);
      return r.json() as Promise<World>;
    })
    .catch((e: unknown) => {
      worldPromise = null;
      throw e instanceof ApiError ? e : new ApiError("Could not load the world map.");
    });
  return worldPromise;
}
