# GreenGap

Team Ultron · 10Alytics Global Hackathon 2026 · Finance Track · SDG 12

GreenGap highlights economies where readiness for greener production outpaces access to formal finance. The country map and scatter plot help locate those gaps, and the profile scorer shows which factors influence the estimated likelihood of formal account access. The demo ships with synthetic figures for 28 economies and a deterministic scoring baseline so frontend integration can begin immediately.

## Quick start

Run from the repository root with Python 3.12 or 3.13.

```sh
python -m venv .venv
# macOS/Linux
source .venv/bin/activate
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
python -m pip install -r api/requirements.txt
python -m uvicorn api.main:app --reload
```

The API runs at `http://localhost:8000`. Open `/docs` for Swagger UI. CORS is open for browser integration.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service status and model availability |
| GET | `/api/countries` | Map and scatter plot data |
| GET | `/api/countries/{iso3}` | Indicators, access estimates and a country insight |
| POST | `/api/score` | Profile probability, band and feature effects |
| GET | `/api/meta` | Form options, model metrics and index weights |

See the [API contract](docs/API_CONTRACT.md) for complete payloads and examples.

## Repository layout

| Folder | What's in it |
| --- | --- |
| [`api/`](api) | FastAPI service, scoring and the trained model (`api/artifacts/model.joblib`) |
| [`frontend/`](frontend/README.md) | Next.js + TypeScript + Tailwind dashboard |
| [`data/`](data/raw/DATA_SOURCES.md) | Country dataset (`processed/`), raw-input templates (`raw/`) and model outputs (`outputs/`) |
| [`docs/`](docs/API_CONTRACT.md) | API contract and ML handoff |
| [`notebooks/`](notebooks) | Findex data audit and model training |
| [`scripts/`](scripts) | Country dataset builder |
| [`design-handoff/`](design-handoff/MASTER_PROMPT.md) | Frontend brief, approved screens and world map geometry |

## Frontend quick start

With the API running on `http://localhost:8000`:

```sh
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

Without `NEXT_PUBLIC_API_URL` the frontend runs on built-in illustrative mock data. See [frontend/README.md](frontend/README.md).

## Architecture and data build

Adapt source CSVs using the [data source guide](data/raw/DATA_SOURCES.md). Rebuild with `python scripts/build_country_scores.py`, then restart the API to pick up the generated JSON. The script accepts `--raw-dir` and `--output` for alternate locations. The FastAPI app validates and indexes the country data at startup. The frontend lives in `frontend/`, with training notebooks in `notebooks/`.

The builder joins the sources by ISO3 and reports economies excluded because of incomplete data. It min-max scales each indicator across the complete-case cohort to 0–100, maps constant columns to 50 and inverts normalized CO₂ intensity. Changing the cohort can change scores and quadrants.

| Index | Component | Weight |
| --- | --- | --- |
| Access | Findex account ownership | 45% |
| Access | Mean of individually normalized IMF branches and mobile agents | 30% |
| Access | SME loan access | 25% |
| Green readiness | Firm energy management | 40% |
| Green readiness | Renewable energy share | 35% |
| Green readiness | Inverted CO₂ intensity | 25% |

Mobile-money ownership is available as a detail indicator. Scores use one decimal place, and values at or above their respective dataset medians count as high.

| Access | Green readiness | Quadrant |
| --- | --- | --- |
| Low | High | Green Gap |
| High | High | Green Leaders |
| High | Low | Access First |
| Low | Low | Emerging Base |

Unbanked adults are estimated as adult population × (1 − account ownership / 100), rounded to a whole person. In the demo both observed and predicted access fields contain synthetic values. With real data, `actual_access` is the Findex percentage, and `predicted_access` uses the supplied country model aggregate when available and the observed percentage otherwise.

## Model handoff

Leon’s trained model is committed at `api/artifacts/model.joblib` (see [docs/ml_handoff.md](docs/ml_handoff.md)); `api/requirements.txt` pins the library versions it was saved with. To replace it, place a trusted `model.joblib` in `api/artifacts/` and restart. A fitted scikit-learn pipeline or LightGBM estimator wrapped with its preprocessing must accept a pandas DataFrame whose columns are the same nine named fields as the score request, with the same strings, integer values and booleans. It must expose `classes_` with positive label `1` and `predict_proba`. Fit on and serve with compatible dependency versions. Load joblib files only from trusted project members.

For measured metrics, serialize a dictionary with `model`, `metrics` (held-out `model_type`, `auc` and `f1`) and optionally `reference` (a full valid score request). `metrics` may only contain `model_type`, `auc`, `f1` and `test_n`; keep anything else under another key. If the file exists but cannot be loaded, the API refuses to start rather than silently falling back to the heuristic. A bare model uses the demo metadata marked `is_mock: true`. The model path computes exact signed Shapley effects against one reference profile. The heuristic path uses deterministic additive effects, with placeholder AUC and F1. To populate the country predictions, aggregate held-out profile probabilities by economy with the survey weights and supply the result in `findex.csv`.

## Deployment

```sh
docker build -f api/Dockerfile -t greengap .
docker run --rm -p 8000:8000 greengap
```

- **Railway** · Connect the GitHub repo and keep its root as the build context. Set `RAILWAY_DOCKERFILE_PATH=api/Dockerfile` or select that path in service settings, and set the health check to `/api/health`. For services using the legacy config file, set its path to `/api/railway.json`. [Railway Dockerfile setup](https://docs.railway.com/builds/dockerfiles)
- **Render** · Create a Docker web service from the repo. Use `./api/Dockerfile` as the Dockerfile path, `.` as the Docker build context, and `/api/health` as the health check path. [Render Docker setup](https://render.com/docs/docker)
- Both platforms supply `PORT`. The source deploy runs with the heuristic. To serve a trained model, build the image with the trusted artifact already present at `api/artifacts/model.joblib` or provision it at that path before startup.
