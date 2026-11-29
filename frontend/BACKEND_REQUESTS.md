# Frontend → backend: integration notes and requests

**From:** frontend (`frontend/` on the `frontend` branch)
**Last checked against:** `greengap-backend` @ `58deaa7` ("Expose country panel data and dataset provenance"), run locally with uvicorn

Thanks, Chris: round 1 is in, and the frontend now uses every new field. All five endpoints work from the browser, and every design panel renders where the API has the data.

---

## Round 1: status

| # | Request | Status | Frontend now |
| --- | --- | --- | --- |
| 1 | `data_status` in `/api/meta` | ✅ Done | "Illustrative data" badges follow `data_status`; the model chip follows `model_metrics.is_mock` |
| 2 | Country `drivers` | ✅ Done (NGA, KEN, GHA, RWA, BRA) | "What moves access here" shows where present, hidden elsewhere |
| 3 | Country `exclusion` splits | ✅ Done (same 5) | "Who is left out" shows the splits present, hidden elsewhere |
| 4 | `account_ownership`, `borrowed_formal` on `/api/countries` | ✅ Done (all 28) | Overview tiles "Median account ownership" and "Borrowed from a formal lender"; peer table columns |
| 5 | `quadrant_thresholds` in `/api/meta` | ✅ Done | The quadrant chart's dividers sit at the thresholds |
| 6 | `income_group`, `green_ready_unbanked`, `model_metrics.test_n` | ✅ Done (`test_n` appears once an artifact supplies it) | Country chip, opportunity count, test size on the Overview and Method pages |
| 6 | Up to 6 `top_factors` | ⏸ Still 4 (optional) | Shows 4. Fine as is |

All percentages from the API are divided by 100, as the contract says, including values at or below 1.

---

## Round 2: small follow-ups

### 1. `borrowed_formal_pct_normalized` in `indicators`
`borrowed_formal_pct` now arrives in `indicators`, but without a `_normalized` partner the frontend can't place its bar, so the row is left out of the "Access to finance" panel. Adding `borrowed_formal_pct_normalized` (0–100 across the cohort, like the others) brings back the design's "Borrowed from a formal lender" row.

### 2. Drivers and exclusion for more economies (when real data lands)
Only 5 of the 28 demo countries have them today. This is fine for the demo, since the panels hide cleanly, but real Findex extracts should fill most countries.

---

## Still open: questions for the team

1. **Segment names.** The approved design says *Leaders / Access-led / Lagging*; the API and README say *Green Leaders / Access First / Emerging Base*. The UI keeps the design's names for now. Which set do we pitch with? Whichever we pick, both sides should use it.
2. **CO₂ unit.** What unit is `co2_per_gdp` in (kg per USD? per PPP $?)? The indicator label just says "CO2 per $ of GDP" until we know.
3. **Folder layout.** The backend branch still has a `web/` placeholder. The frontend lives in `frontend/`, so `web/` can be dropped when the branches merge. Both branches edit the root `README.md`, so expect one small conflict there.
4. **Deployment.** Once the API is on Railway or Render, please share the URL. The frontend only needs `NEXT_PUBLIC_API_URL=<that URL>`.
5. **Employment (FYI, no action).** The form asks for employed, self-employed or not working, and sends `employed: true` for the first two. If the trained model can tell employed from self-employed, we can send that later.
