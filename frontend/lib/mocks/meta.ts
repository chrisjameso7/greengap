/**
 * ILLUSTRATIVE MOCK DATA in the backend's GET /api/meta shape. Model metrics are the
 * ones shown in the approved design (Main.dc.html); index weights mirror the backend
 * (api/weights.py on the greengap-backend branch).
 */
import type { Meta } from "../types";
import { MOCK_COUNTRIES } from "./countries";

export const MOCK_META: Meta = {
  features: {
    economies: MOCK_COUNTRIES.map((c) => c.iso3).sort(),
    education: ["primary_or_less", "secondary", "tertiary"],
    gender: ["female", "male"],
    income_quintile: [1, 2, 3, 4, 5],
  },
  model_metrics: { model_type: "LightGBM", auc: 0.87, f1: 0.81, is_mock: true, test_n: 29000 },
  data_status: "synthetic",
  // The design's sample data splits at 50.
  quadrant_thresholds: { access: 50, green_readiness: 50 },
  index_weights: {
    access: {
      findex_account_ownership: 0.45,
      imf_branches_and_agents: 0.3,
      sme_credit_access: 0.25,
    },
    green_readiness: {
      firms_energy_management: 0.4,
      renewable_energy_share: 0.35,
      co2_intensity_inverted: 0.25,
    },
  },
  summary: {
    account_ownership_change: { pts: 6.2, since: 2021 },
    biggest_lever: {
      title: "Mobile phone, no account",
      note: "Owning a phone adds +12 pts to predicted access across Green Gap countries — mobile money is the fastest bridge.",
    },
  },
};
