# Frontend → backend: integration notes and requests

**From:** frontend (`frontend/` on the `frontend` branch)
**Last checked against:** `greengap-backend` @ `94def72` ("Normalize formal borrowing for country indicator bars") and PR #1 `leon/ml-pipeline` @ `21bd3b3`, run locally with uvicorn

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

## Round 2: status

| # | Request | Status |
| --- | --- | --- |
| 1 | `borrowed_formal_pct_normalized` in `indicators` | ✅ Done (all 28). "Borrowed from a formal lender" is back in the Access panel with its bar |
| 2 | Drivers and exclusion for more economies | ⏳ Waiting on real data. The demo covers 5 economies; wider coverage depends on the real Findex extracts and country-level model attributions. The frontend needs no change: the panels appear for any country that has the data |

Nothing else is outstanding on the data side.

---

## Round 3: wiring in Leon's model (PR #1)

We ran the backend locally with Leon's model (fixed wrapper, see `ML_REQUESTS.md`) and his exact library versions. `model_loaded: true`, scoring takes about 7 ms, and the frontend shows "Model live" end to end. To ship it:

1. **Pin the ML libraries in `api/requirements.txt` to Leon's versions.** A joblib file is a pickle and only reliably loads on the versions it was saved with; the current ranges would let the Docker build pick something newer.
   ```
   scikit-learn==1.9.1
   lightgbm==4.7.0
   pandas==3.1.1
   numpy==2.5.5
   joblib==1.6.0
   ```
   (`python:3.12-slim` matches Leon's Python 3.12.) `shap` can be dropped, since the API computes its own Shapley effects.
2. **Make a rejected artifact visible.** Today a bad wrapper only logs a warning and quietly serves the demo scorer, which is exactly what happened with the first version of the file. Consider failing loudly at startup when `model.joblib` exists but doesn't load (or exposing the reason in `/api/health`).
3. **Feed Leon's `data/outputs/findex.csv` into the builder.**
   - `predicted_access` and `driver_*` go in as the optional columns, the drivers once they're in probability units.
   - His `actual_access` is real Findex 2025 account ownership and can replace the synthetic `account_ownership_pct`.
   - Expect the map to change: Senegal goes 57 → 77%, Nigeria 50 → 63%, Bangladesh 56 → 43%. Segments will move, since the medians will too.
   - Switch to `--data-status real` only once all inputs are real. The frontend then drops its "Illustrative data" badges by itself.
4. **Rwanda** isn't in the Findex 2025 sample, so the model has no country effect for it. Drop it from the dataset, or keep it with a note.
5. **Merge order:** merge `greengap-backend` into `main` first, then Leon's PR (rebased), then `frontend`. Both `greengap-backend` and Leon's PR add `.gitignore`. Leon's ignores `data/processed/`, which would hide future rebuilds of `country_scores.json`. Backend's ignores `api/artifacts/*.joblib`, which is fine because Leon's file is committed and stays tracked.

The frontend needs no change for any of this.

---

## Still open: questions for the team

1. **Segment names.** The approved design says *Leaders / Access-led / Lagging*; the API and README say *Green Leaders / Access First / Emerging Base*. The UI keeps the design's names for now. Which set do we pitch with? Whichever we pick, both sides should use it.
2. **CO₂ unit.** What unit is `co2_per_gdp` in (kg per USD? per PPP $?)? The indicator label just says "CO2 per $ of GDP" until we know.
3. **Folder layout.** The backend branch still has a `web/` placeholder. The frontend lives in `frontend/`, so `web/` can be dropped when the branches merge. Both branches edit the root `README.md`, so expect one small conflict there.
4. **Deployment.** Once the API is on Railway or Render, please share the URL. The frontend only needs `NEXT_PUBLIC_API_URL=<that URL>`.
5. **Employment (FYI, no action).** The form asks for employed, self-employed or not working, and sends `employed: true` for the first two. If the trained model can tell employed from self-employed, we can send that later.
