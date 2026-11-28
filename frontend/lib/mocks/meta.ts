/**
 * ILLUSTRATIVE MOCK DATA — model metrics as shown in the approved design
 * (Main.dc.html). Index weights are equal placeholders until the backend
 * publishes the real ones via GET /api/meta.
 */
import type { Meta } from "../types";

export const MOCK_META: Meta = {
  features: [
    "economy",
    "age",
    "gender",
    "education",
    "income_quintile",
    "employed",
    "urban",
    "has_mobile",
    "has_internet",
  ],
  model_metrics: { auc: 0.87, f1: 0.81 },
  model_name: "LightGBM",
  test_n: 29000,
  index_weights: {
    access: {
      "Account ownership": 0.25,
      "Borrowed from a formal lender": 0.25,
      "Mobile money account": 0.25,
      "Mobile money agents / 100k adults": 0.25,
    },
    green: {
      "Firms with energy-management measures": 0.25,
      "Firms with environmental targets": 0.25,
      "Renewable share of energy use": 0.25,
      "CO2 per $ of GDP": 0.25,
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
