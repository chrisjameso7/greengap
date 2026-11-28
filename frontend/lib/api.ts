/**
 * The only data access point for the UI.
 *
 * Mode is chosen by env (see lib/config.ts):
 *   - NEXT_PUBLIC_API_URL unset, or NEXT_PUBLIC_USE_MOCKS=true  →  lib/mocks
 *   - otherwise                                                →  `${NEXT_PUBLIC_API_URL}/api/...`
 *
 * Every response goes through normalize*() so the UI can rely on the types in
 * lib/types.ts even if the backend omits `quadrant` or sends shares as 0–100.
 */
import { API_URL, USE_MOCKS } from "./config";
import { computeQuadrant, isQuadrant } from "./segments";
import type { Country, CountryDetail, Meta, ScoreRequest, ScoreResponse } from "./types";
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
    let detail = "";
    try {
      const body = (await res.json()) as { detail?: unknown };
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(detail || `Request failed (${res.status})`, res.status);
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

/* ---------- normalisation ---------- */

/** Accepts 0–1 (contract) or 0–100 and returns 0–1. */
function share(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return NaN;
  return n > 1 ? n / 100 : n;
}
const optShare = (v: unknown) => (v === undefined || v === null ? undefined : share(v));

type RawCountry = Omit<Country, "quadrant"> & { quadrant?: unknown };

export function normalizeCountry(c: RawCountry): Country {
  return {
    ...c,
    access_score: Number(c.access_score),
    green_score: Number(c.green_score),
    unbanked_adults: Number(c.unbanked_adults),
    quadrant: isQuadrant(c.quadrant) ? c.quadrant : computeQuadrant(Number(c.access_score), Number(c.green_score)),
    account_ownership: optShare(c.account_ownership),
    borrowed_formal: optShare(c.borrowed_formal),
  };
}

type RawDetail = Omit<CountryDetail, "quadrant" | "peers"> & { quadrant?: unknown; peers?: RawCountry[] };

function normalizeDetail(d: RawDetail): CountryDetail {
  const ex = d.exclusion ?? { gender: [], location: [], income: [] };
  const fix = (g: { label: string; value: number }[] = []) => g.map((x) => ({ ...x, value: share(x.value) }));
  return {
    ...d,
    ...normalizeCountry(d),
    indicators: d.indicators ?? { access: [], green: [] },
    predicted_access: share(d.predicted_access),
    actual_access: share(d.actual_access),
    drivers: d.drivers ?? [],
    exclusion: { gender: fix(ex.gender), location: fix(ex.location), income: fix(ex.income) },
    peers: (d.peers ?? []).map(normalizeCountry),
  };
}

function normalizeScore(s: ScoreResponse): ScoreResponse {
  const probability = share(s.probability);
  const band = s.band ?? (probability < 0.35 ? "low" : probability <= 0.65 ? "medium" : "high");
  return { probability, band, top_factors: s.top_factors ?? [] };
}

/* ---------- public API ---------- */

export async function getCountries(): Promise<Country[]> {
  const raw = USE_MOCKS ? await viaMock(async () => (await mocks()).countries()) : await http<RawCountry[]>("/api/countries");
  return raw.map(normalizeCountry);
}

export async function getCountry(iso3: string): Promise<CountryDetail> {
  const code = encodeURIComponent(iso3.toUpperCase());
  const raw = USE_MOCKS ? await viaMock(async () => (await mocks()).country(code)) : await http<RawDetail>(`/api/countries/${code}`);
  return normalizeDetail(raw);
}

export async function scoreProfile(body: ScoreRequest): Promise<ScoreResponse> {
  const raw = USE_MOCKS
    ? await viaMock(async () => (await mocks()).score(body))
    : await http<ScoreResponse>("/api/score", { method: "POST", body: JSON.stringify(body) });
  return normalizeScore(raw);
}

export async function getMeta(): Promise<Meta> {
  return USE_MOCKS ? viaMock(async () => (await mocks()).meta()) : http<Meta>("/api/meta");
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
