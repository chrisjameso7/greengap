/**
 * ILLUSTRATIVE MOCK DATA — not real statistics.
 * Nigeria is transcribed from design-handoff/screens/Country.dc.html.
 * Every other country is generated deterministically from its mock scores so
 * that each /countries/[iso3] page renders. Replaced by GET /api/countries/{iso3}.
 */
import type { CountryDetail, Driver, ExclusionGroup, ExclusionSplit, Indicator, OpportunityProduct } from "../types";
import { computeQuadrant } from "../segments";
import { MOCK_COUNTRIES, type MockCountry } from "./countries";

export type MockCountryDetail = Omit<CountryDetail, "quadrant" | "peers"> & { peers: MockCountry[] };

const byIso = new Map(MOCK_COUNTRIES.map((c) => [c.iso3, c]));

const NIGERIA_DETAIL: Omit<MockCountryDetail, keyof MockCountry> = {
  indicators: {
    access: [
      { name: "Account ownership", value: "45%", pct: 34, source: "Global Findex 2025" },
      { name: "Borrowed from a formal lender", value: "7%", pct: 18, source: "Global Findex 2025" },
      { name: "Mobile money account", value: "14%", pct: 22, source: "Global Findex 2025" },
      { name: "Mobile money agents / 100k adults", value: 612, pct: 46, source: "IMF Financial Access Survey" },
    ],
    green: [
      { name: "Firms with energy-management measures", value: "41%", pct: 72, source: "WB Enterprise Surveys" },
      { name: "Firms with environmental targets", value: "19%", pct: 58, source: "WB Enterprise Surveys" },
      { name: "Renewable share of energy use", value: "78%", pct: 80, source: "World Bank WDI" },
      { name: "CO2 per $ of GDP (kg)", value: "0.18", pct: 70, source: "World Bank WDI" },
    ],
  },
  predicted_access: 0.51,
  actual_access: 0.45,
  drivers: [
    { feature: "Owns a mobile phone", effect: 0.12 },
    { feature: "Secondary education+", effect: 0.09 },
    { feature: "Employed", effect: 0.05 },
    { feature: "Female", effect: -0.05 },
    { feature: "Rural", effect: -0.07 },
    { feature: "Poorest 40%", effect: -0.11 },
    { feature: "No internet access", effect: -0.14 },
  ],
  exclusion: {
    gender: [
      { label: "Men", value: 0.53 },
      { label: "Women", value: 0.37 },
    ],
    location: [
      { label: "Urban", value: 0.61 },
      { label: "Rural", value: 0.33 },
    ],
    income: [
      { label: "Richest 60%", value: 0.55 },
      { label: "Poorest 40%", value: 0.3 },
    ],
  },
  peers: [byIso.get("KEN")!, byIso.get("GHA")!],
  opportunity: {
    summary:
      "Firms already invest in energy management, but most adults lack an account. Products built on phones and cash-flow data, not collateral, close the gap fastest.",
    green_ready_unbanked: 18_700_000,
    products: [
      { name: "Mobile money green savings", description: "Has a phone, no account — the largest single lever (+12 pts)." },
      { name: "Pay-as-you-go solar finance", description: "Daily repayments build a credit record for rural households." },
      { name: "MSME energy-efficiency credit", description: "Priced on transaction history and energy savings, not collateral." },
    ],
  },
};

/* ---------- generator for the other countries ---------- */

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}
const r2 = (n: number) => Math.round(n * 100) / 100;
const clampShare = (n: number) => Math.min(0.98, Math.max(0.03, n));

/** Raw indicator values for a country, so "pct" can be placed between sample low and high. */
function rawIndicators(c: MockCountry) {
  const acct = c.account_ownership ?? c.access_score / 100;
  return {
    account: acct * 100,
    borrowed: (c.borrowed_formal ?? 0.1) * 100,
    mobileMoney: Math.round(acct * 30 + c.access_score / 5 * (0.6 + hash01(c.iso3 + "mm") * 0.6)),
    agents: Math.round(120 + c.access_score * 7 * (0.7 + hash01(c.iso3 + "ag") * 0.6)),
    energyMgmt: Math.round(c.green_score * 0.65),
    envTargets: Math.round(c.green_score * 0.3),
    renewables: Math.round(Math.min(95, Math.max(5, c.green_score * 1.1 + (hash01(c.iso3 + "re") - 0.5) * 30))),
    co2: r2(Math.max(0.05, 0.5 - c.green_score / 200 + (hash01(c.iso3 + "co") - 0.5) * 0.1)),
  };
}

const ALL_RAW = MOCK_COUNTRIES.map(rawIndicators);
function position(key: keyof ReturnType<typeof rawIndicators>, v: number, lowerIsBetter = false): number {
  const vals = ALL_RAW.map((r) => r[key]);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  if (hi === lo) return 50;
  const p = ((v - lo) / (hi - lo)) * 100;
  return Math.round(lowerIsBetter ? 100 - p : p);
}

function genIndicators(c: MockCountry): MockCountryDetail["indicators"] {
  const r = rawIndicators(c);
  const access: Indicator[] = [
    { name: "Account ownership", value: `${Math.round(r.account)}%`, pct: position("account", r.account), source: "Global Findex 2025" },
    { name: "Borrowed from a formal lender", value: `${Math.round(r.borrowed)}%`, pct: position("borrowed", r.borrowed), source: "Global Findex 2025" },
    { name: "Mobile money account", value: `${r.mobileMoney}%`, pct: position("mobileMoney", r.mobileMoney), source: "Global Findex 2025" },
    { name: "Mobile money agents / 100k adults", value: r.agents, pct: position("agents", r.agents), source: "IMF Financial Access Survey" },
  ];
  const green: Indicator[] = [
    { name: "Firms with energy-management measures", value: `${r.energyMgmt}%`, pct: position("energyMgmt", r.energyMgmt), source: "WB Enterprise Surveys" },
    { name: "Firms with environmental targets", value: `${r.envTargets}%`, pct: position("envTargets", r.envTargets), source: "WB Enterprise Surveys" },
    { name: "Renewable share of energy use", value: `${r.renewables}%`, pct: position("renewables", r.renewables), source: "World Bank WDI" },
    { name: "CO2 per $ of GDP (kg)", value: r.co2.toFixed(2), pct: position("co2", r.co2, true), source: "World Bank WDI" },
  ];
  return { access, green };
}

function genDrivers(c: MockCountry, scale: number): Driver[] {
  return NIGERIA_DETAIL.drivers
    .map((d, i) => ({ feature: d.feature, effect: r2(d.effect * scale * (0.8 + hash01(c.iso3 + i) * 0.4)) }))
    .filter((d) => d.effect !== 0)
    .sort((a, b) => b.effect - a.effect);
}

function genExclusion(acct: number, scale: number): Record<ExclusionSplit, ExclusionGroup[]> {
  const g = 0.16 * scale;
  return {
    gender: [
      { label: "Men", value: r2(clampShare(acct + g / 2)) },
      { label: "Women", value: r2(clampShare(acct - g / 2)) },
    ],
    location: [
      { label: "Urban", value: r2(clampShare(acct + 0.16 * scale)) },
      { label: "Rural", value: r2(clampShare(acct - 0.12 * scale)) },
    ],
    income: [
      { label: "Richest 60%", value: r2(clampShare(acct + 0.1 * scale)) },
      { label: "Poorest 40%", value: r2(clampShare(acct - 0.15 * scale)) },
    ],
  };
}

function genPeers(c: MockCountry): MockCountry[] {
  const others = MOCK_COUNTRIES.filter((o) => o.iso3 !== c.iso3);
  const sameRegion = others.filter((o) => o.region === c.region);
  const gap = (o: MockCountry) => o.green_score - o.access_score;
  const leaders = sameRegion
    .filter((o) => computeQuadrant(o.access_score, o.green_score) === "leaders")
    .sort((a, b) => b.access_score - a.access_score);
  const near = (pool: MockCountry[]) => [...pool].sort((a, b) => Math.abs(gap(a) - gap(c)) - Math.abs(gap(b) - gap(c)));
  const picked: MockCountry[] = [];
  for (const o of [...leaders, ...near(sameRegion), ...near(others)]) {
    if (picked.length >= 2) break;
    if (!picked.includes(o)) picked.push(o);
  }
  return picked;
}

const PRODUCTS: Record<ReturnType<typeof computeQuadrant>, OpportunityProduct[]> = {
  green_gap: [
    { name: "Mobile money green savings", description: "Phone-first accounts reach adults that branches never will." },
    { name: "Pay-as-you-go solar finance", description: "Daily repayments build a credit record for rural households." },
    { name: "MSME energy-efficiency credit", description: "Priced on transaction history and energy savings, not collateral." },
  ],
  leaders: [
    { name: "Green MSME credit lines", description: "On-lend through banks that already reach most firms." },
    { name: "Sustainability-linked loans", description: "Margin steps down as firms hit energy and emissions targets." },
    { name: "Green deposit products", description: "Fund green lending from a broad, banked customer base." },
  ],
  access_led: [
    { name: "Energy-efficiency upgrade loans", description: "Finance already reaches firms; tie it to cutting energy use." },
    { name: "Transition-linked credit", description: "Pricing that rewards measurable progress on green practice." },
    { name: "Green audit + credit bundles", description: "Pair lending with technical help to raise green readiness." },
  ],
  lagging: [
    { name: "Agent-assisted accounts", description: "Opened at a local agent with basic ID — the first step to credit." },
    { name: "Pay-as-you-go solar finance", description: "Builds energy access and a repayment record together." },
    { name: "Green savings goals", description: "Automated savings toward efficient equipment." },
  ],
};

const SUMMARY: Record<ReturnType<typeof computeQuadrant>, string> = {
  green_gap:
    "Firms are green-ready, but most adults lack an account. Products built on phones and cash-flow data, not collateral, close the gap fastest.",
  leaders:
    "Access and green readiness are both strong. Capital can scale green lending through rails that already reach most adults and firms.",
  access_led:
    "Finance reaches most adults, but firms lag on green practice. Capital works best when tied to measurable efficiency gains.",
  lagging:
    "Both access and green readiness trail the sample. Low-barrier accounts and basic energy access come before larger green credit.",
};

function generate(c: MockCountry): MockCountryDetail {
  const acct = c.account_ownership ?? c.access_score / 100;
  const scale = Math.min(1.4, Math.max(0.45, (1 - acct) / 0.55));
  const q = computeQuadrant(c.access_score, c.green_score);
  return {
    ...c,
    indicators: genIndicators(c),
    predicted_access: r2(clampShare(acct + (c.green_score - c.access_score) / 400)),
    actual_access: acct,
    drivers: genDrivers(c, scale),
    exclusion: genExclusion(acct, scale),
    peers: genPeers(c),
    opportunity: {
      summary: SUMMARY[q],
      green_ready_unbanked: Math.round(c.unbanked_adults * (c.green_score / 100) * 0.45),
      products: PRODUCTS[q],
    },
  };
}

export function getMockDetail(iso3: string): MockCountryDetail | undefined {
  const c = byIso.get(iso3.toUpperCase());
  if (!c) return undefined;
  if (c.iso3 === "NGA") return { ...c, ...NIGERIA_DETAIL };
  return generate(c);
}
