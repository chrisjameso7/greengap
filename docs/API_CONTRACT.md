# GreenGap API contract

Base URL for local development is `http://localhost:8000`. All five successful responses use HTTP 200 and JSON. Send `Content-Type: application/json` for scoring. Browser clients may use any origin.

## GET /api/health

```json
{"status":"ok","model_loaded":false}
```

`model_loaded` becomes true when a compatible artifact loads successfully.

## GET /api/countries

Returns an array of country summaries, one per economy in the current dataset.

```json
[{"iso3":"NGA","name":"Nigeria","region":"Sub-Saharan Africa","access_score":44.2,"green_score":68.5,"quadrant":"Green Gap","unbanked_adults":58400000,"account_ownership":50.0,"borrowed_formal":7.0,"income_group":"Lower-middle income"}]
```

Scores are numbers from 0 to 100. `unbanked_adults` is a nonnegative integer. Quadrants are `Green Gap`, `Green Leaders`, `Access First` and `Emerging Base`.

## GET /api/countries/{iso3}

Returns a summary object with these additional fields. Codes are case-insensitive. An unknown code returns HTTP 404 with `{"detail":"Country not found"}`.

| Field | Type | Meaning |
| --- | --- | --- |
| `indicators` | Object of numbers | Eight raw values plus eight corresponding `_normalized` values |
| `predicted_access` | Number, 0–100 | Country model aggregation when supplied, demo estimate in the fixture |
| `actual_access` | Number, 0–100 | Findex account ownership or demo equivalent |
| `unlock_insight` | String | Actionable country takeaway |

Raw keys are `account_ownership_pct`, `mobile_money_pct`, `branches_per_100k`, `mobile_agents_per_100k`, `sme_loan_access_pct`, `firms_energy_mgmt_pct`, `renewable_energy_pct` and `co2_per_gdp`. All normalized counterparts are on a 0–100 scale. A higher `co2_per_gdp_normalized` means lower raw intensity. Rebuilt datasets use observed access as a placeholder when an aggregate has yet to be supplied.

## POST /api/score

```json
{"economy":"NGA","age":30,"gender":"female","education":"secondary","income_quintile":2,"employed":true,"urban":false,"has_mobile":true,"has_internet":false}
```

All fields are required. `economy` is an uppercase ISO3 from metadata. `age` is an integer from 15 through 120. Income quintile is an integer from 1 through 5, with 1 representing the lowest. Use the gender and education values from metadata and JSON booleans for the four flags.

```json
{"probability":0.22,"band":"low","top_factors":[{"feature":"has_internet","effect":-0.14},{"feature":"urban","effect":-0.09},{"feature":"income_quintile","effect":-0.07},{"feature":"has_mobile","effect":0.08}]}
```

Probabilities and effects are rounded to four decimal places. Bands are low below 0.35, medium from 0.35 up to 0.70 and high from 0.70. The four largest absolute effects are returned from most negative to most positive and are expressed in probability units. Invalid payloads return FastAPI’s HTTP 422 validation response. Unknown economies return HTTP 422 with `{"detail":"Unknown economy"}`. An economy in the dataset that the loaded model was not trained on returns HTTP 422 with `{"detail":"Scoring is not available for this economy"}`. A model inference failure returns HTTP 503 with `{"detail":"Scoring is temporarily unavailable"}`.

## GET /api/meta

```json
{
  "features": {
    "economies": ["NGA"],
    "education": ["primary_or_less", "secondary", "tertiary"],
    "gender": ["female", "male"],
    "income_quintile": [1, 2, 3, 4, 5]
  },
  "model_metrics": {
    "model_type": "LightGBM (Baseline: Logistic Regression)",
    "auc": 0.84,
    "f1": 0.79,
    "is_mock": true
  },
  "data_status": "synthetic",
  "quadrant_thresholds": {"access": 44.400000000000006, "green_readiness": 44.8},
  "index_weights": {
    "access": {"findex_account_ownership": 0.45, "imf_branches_and_agents": 0.3, "sme_credit_access": 0.25},
    "green_readiness": {"firms_energy_management": 0.4, "renewable_energy_share": 0.35, "co2_intensity_inverted": 0.25}
  }
}
```

The example shows one economy for brevity. `features.economies` lists the economies that can be scored: every dataset economy with the heuristic, and only those the trained model knows when a model is loaded (Rwanda is not in the Findex 2025 sample, for example). Country endpoints still serve every dataset economy. Metrics describe a trained model only when its artifact supplies measured metrics and `is_mock` is false.

## Frontend integration fields

Country summaries and details send account_ownership and available borrowed_formal as percentages from 0 through 100. Divide these values by 100 in the frontend, including values at or below 1. Formal borrowing means borrowing from a formal financial institution. Optional income_group is a display label. Details also mirror borrowing as indicators.borrowed_formal_pct and provide indicators.borrowed_formal_pct_normalized. The normalized bar value is on a 0–100 scale using the economies in the scoring cohort with reported borrowing. Equal rates all map to 50. Both indicator keys are omitted when borrowing is unavailable. Borrowing does not affect the access index or quadrant.

Country details can include the following fields when available.

~~~json
{
  "drivers": [
    {"feature": "has_internet", "effect": -0.14},
    {"feature": "has_mobile", "effect": 0.12}
  ],
  "exclusion": {
    "gender": [{"label": "Men", "value": 53}, {"label": "Women", "value": 47}],
    "location": [{"label": "Urban", "value": 61}, {"label": "Rural", "value": 39}],
    "income": [{"label": "Richest 60%", "value": 59}, {"label": "Poorest 40%", "value": 36}]
  },
  "green_ready_unbanked": 16200000
}
~~~

This example shows two drivers for brevity. Drivers use score-request keys and signed probability units, ordered by absolute effect. A value of 0.12 represents +12 percentage points. In the real dataset they are respondent-level SHAP effects averaged by economy. Each available exclusion split has two groups in the displayed order and uses 0–100 percentages. Optional fields and incomplete splits are omitted. The opportunity count is in adults.

Metadata adds data_status (synthetic or real) and quadrant_thresholds (access and green_readiness, both on the 0–100 scale). Use data_status for the country-data badge, model_metrics.is_mock for the model metrics and /api/health.model_loaded for artifact availability. Chart dividers should use quadrant_thresholds. Scores at or above a threshold are high. model_metrics.test_n is present when the artifact supplies a held-out test size.

Account ownership and formal borrowing are available for all 28 demo countries. The demo has illustrative drivers and exclusion splits for Nigeria, Kenya, Ghana, Rwanda and Brazil.
