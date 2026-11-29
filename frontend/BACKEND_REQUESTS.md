# Frontend → backend: integration notes and requests

**From:** frontend (`frontend/` on the `frontend` branch)
**Checked against:** `greengap-backend` @ `3076bf2` ("Build GreenGap API and country scoring pipeline"), run locally with uvicorn

The frontend is integrated with the API as it stands: all five endpoints work in the browser (CORS is fine). Nothing below blocks the demo. Each request switches on a panel or figure that is hidden or simplified today.

---

## Already handled on the frontend (no backend change needed)

| Backend behaviour | What the frontend does |
| --- | --- |
| Quadrant labels `Green Gap` / `Green Leaders` / `Access First` / `Emerging Base` | Mapped to the UI's segments |
| Segments split at the dataset **medians**, not 50 | The quadrant chart's blocks meet at the medians, worked out from `/api/countries` |
| `indicators` is a flat dict with `*_normalized` keys | Turned into the "Access to finance" and "Green readiness" panels, using `_normalized` as the bar position |
| `actual_access` / `predicted_access` on 0–100 | Converted to shares |
| `unlock_insight` | Shown in the "Where capital should go" panel |
| `top_factors` uses request keys (`urban`, `has_internet`, …) | Labelled from the profile's own answers, e.g. `urban: false` → "Rural" |
| `employed` is a boolean; education uses `primary_or_less` | The form sends exactly the documented body (self-employed counts as employed) |
| No `peers` | Picked on the client: same-region Leaders first, then the most similar gap |
| `model_metrics.is_mock: true` | Score page shows "Demo model"; metrics are labelled "Placeholder" |
| FastAPI 422 validation errors | Shown as readable messages |

---

## Requests, in priority order

### 1. A data-status flag in `GET /api/meta`
The UI shows **"Illustrative data"** badges while figures are synthetic. The API has no signal for that today, so the frontend uses `model_metrics.is_mock` as a stand-in. That stand-in is wrong as soon as Leon's model loads while the country data is still synthetic, or the other way round.

```json
{ "data_status": "synthetic" }   // or "real"
```

### 2. Country-level drivers on `GET /api/countries/{iso3}`
The design's **"What moves access here"** chart (SHAP diverging bars) is hidden because there is no data for it.

```json
"drivers": [
  { "feature": "has_mobile", "effect": 0.12 },
  { "feature": "has_internet", "effect": -0.14 }
]
```
Mean SHAP effect per feature across the economy's respondents, in probability units (0.12 = +12 pts), using the same feature keys as `POST /api/score`. Around 5–8 features is ideal.

### 3. Exclusion splits on `GET /api/countries/{iso3}`
The design's **"Who is left out"** panel (account ownership by group) is hidden. Findex publishes these breakdowns.

```json
"exclusion": {
  "gender":   [{ "label": "Men", "value": 53 }, { "label": "Women", "value": 37 }],
  "location": [{ "label": "Urban", "value": 61 }, { "label": "Rural", "value": 33 }],
  "income":   [{ "label": "Richest 60%", "value": 55 }, { "label": "Poorest 40%", "value": 30 }]
}
```
Values 0–100, two groups per split, more advantaged group first. Any split you can't fill can be left out; the UI only shows the ones present.

### 4. Account ownership and formal borrowing on `GET /api/countries`
The Overview's **"Median account ownership"** and **"Borrowed from a formal lender"** tiles, and the peer table's account and borrowing columns, need these per country. Without them the Overview shows the median access and green scores instead, and the columns are hidden.

```json
{ "iso3": "NGA", "...": "...", "account_ownership": 50.0, "borrowed_formal": 7.0 }
```
Both 0–100, from Findex. `borrowed_formal` means "borrowed from a formal financial institution", and is also welcome as `borrowed_formal_pct` in `indicators`.

### 5. The quadrant thresholds in `GET /api/meta`
The frontend recomputes the medians from the country list. If the scoring cohort ever differs from the list (e.g. excluded economies), the chart split and the segments would disagree.

```json
"quadrant_thresholds": { "access": 44.4, "green_readiness": 44.8 }
```

### 6. Small optional fields
- `income_group` on countries, e.g. "Lower-middle income". It's shown as a chip on the country page.
- `model_metrics.test_n`, the held-out test size, shown on the Overview and Method pages.
- `top_factors`: the chart has room for up to 6. Returning 6, or all 9, is welcome; 4 still works.
- An optional `green_ready_unbanked` count (adults) per country for the opportunity panel.

---

## Questions for the team

1. **Segment names.** The approved design says *Leaders / Access-led / Lagging*; the API and README say *Green Leaders / Access First / Emerging Base*. The UI keeps the design's names for now. Which set do we pitch with? Whichever we pick, both sides should use it.
2. **CO₂ unit.** What unit is `co2_per_gdp` in (kg per USD? per PPP $?), so the indicator label can say it?
3. **Employment.** The form asks for employed, self-employed or not working, but the API takes a boolean. That's fine for now. If the model can tell employed from self-employed, we can send it.
4. **Folder layout.** The backend branch has a `web/` placeholder for the frontend. The frontend lives in `frontend/`, so `web/` can be dropped when the branches merge. Both branches also edit the root `README.md`, so expect one small conflict there.
5. **Deployment.** Once the API is on Railway or Render, please share the URL. The frontend only needs `NEXT_PUBLIC_API_URL=<that URL>`. CORS `*` is fine for the demo; it can be narrowed to the frontend's domain later.
