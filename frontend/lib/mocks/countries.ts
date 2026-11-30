/**
 * ILLUSTRATIVE MOCK DATA — not real statistics.
 * Scores, regions and unbanked adults come from the sample data in
 * design-handoff/screens/Main.dc.html. Account ownership and formal borrowing
 * are placeholders chosen to be consistent with the design's headline tiles.
 * Replaced by GET /api/countries once NEXT_PUBLIC_API_URL is set.
 */
import type { Country } from "../types";

type Row = [
  name: string,
  iso3: string,
  region: string,
  access: number,
  green: number,
  unbankedMillions: number,
  incomeGroup: string,
  accountOwnership: number,
  borrowedFormal: number,
];

const ROWS: Row[] = [
  ["Nigeria", "NGA", "Sub-Saharan Africa", 38, 64, 64.1, "Lower-middle income", 0.45, 0.07],
  ["Ethiopia", "ETH", "Sub-Saharan Africa", 30, 62, 41.2, "Low income", 0.46, 0.05],
  ["Tanzania", "TZA", "Sub-Saharan Africa", 44, 63, 18.3, "Lower-middle income", 0.53, 0.09],
  ["Senegal", "SEN", "Sub-Saharan Africa", 41, 58, 5.6, "Lower-middle income", 0.42, 0.06],
  ["DR Congo", "COD", "Sub-Saharan Africa", 22, 55, 38.7, "Low income", 0.26, 0.04],
  ["Uganda", "UGA", "Sub-Saharan Africa", 46, 57, 10.9, "Low income", 0.55, 0.11],
  ["Morocco", "MAR", "MENA", 40, 57, 15.6, "Lower-middle income", 0.44, 0.07],
  ["Bangladesh", "BGD", "South Asia", 42, 54, 61.0, "Lower-middle income", 0.56, 0.116],
  ["Kenya", "KEN", "Sub-Saharan Africa", 78, 61, 6.3, "Lower-middle income", 0.82, 0.21],
  ["Ghana", "GHA", "Sub-Saharan Africa", 64, 56, 6.1, "Lower-middle income", 0.68, 0.12],
  ["Brazil", "BRA", "Latin America", 84, 66, 24.0, "Upper-middle income", 0.86, 0.28],
  ["India", "IND", "South Asia", 80, 53, 155.0, "Lower-middle income", 0.78, 0.12],
  ["South Africa", "ZAF", "Sub-Saharan Africa", 83, 38, 6.6, "Upper-middle income", 0.85, 0.2],
  ["Indonesia", "IDN", "East Asia", 58, 44, 88.0, "Upper-middle income", 0.57, 0.14],
  ["Egypt", "EGY", "MENA", 39, 34, 47.3, "Lower-middle income", 0.27, 0.06],
  ["Pakistan", "PAK", "South Asia", 24, 36, 107.6, "Lower-middle income", 0.21, 0.04],
  ["Colombia", "COL", "Latin America", 62, 58, 15.8, "Upper-middle income", 0.6, 0.16],
  ["Côte d’Ivoire", "CIV", "Sub-Saharan Africa", 48, 46, 9.2, "Lower-middle income", 0.51, 0.12],
];

/** Quadrant is deliberately omitted here so the client-side fallback is exercised. */
export type MockCountry = Omit<Country, "quadrant">;

export const MOCK_COUNTRIES: MockCountry[] = ROWS.map(
  ([name, iso3, region, access, green, unb, income, acct, borrow]) => ({
    iso3,
    name,
    region,
    access_score: access,
    green_score: green,
    unbanked_adults: Math.round(unb * 1e6),
    income_group: income,
    account_ownership: acct,
    borrowed_formal: borrow,
  }),
);
