import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import TypeAdapter

from .schemas import Country, CountryDetail, Health, Meta, ScoreRequest, ScoreResponse
from .scoring import Scorer
from .weights import INDEX_WEIGHTS

logger = logging.getLogger(__name__)
DATA = Path(__file__).resolve().parents[1] / "data" / "processed" / "country_scores.json"


@asynccontextmanager
async def lifespan(app: FastAPI):
    records = TypeAdapter(list[CountryDetail]).validate_json(DATA.read_bytes())
    countries = {record.iso3: record for record in records}
    if not records or len(countries) != len(records):
        raise ValueError("Country data must contain unique ISO3 records")
    app.state.countries = countries
    app.state.scorer = Scorer()
    yield


app = FastAPI(title="GreenGap API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)


@app.get("/api/health", response_model=Health)
def health(request: Request):
    return {"status": "ok", "model_loaded": request.app.state.scorer.model is not None}


@app.get("/api/countries", response_model=list[Country])
def countries(request: Request):
    return list(request.app.state.countries.values())


@app.get("/api/countries/{iso3}", response_model=CountryDetail)
def country(iso3: str, request: Request):
    result = request.app.state.countries.get(iso3.upper())
    if result is None:
        raise HTTPException(404, "Country not found")
    return result


@app.post("/api/score", response_model=ScoreResponse)
def score(profile: ScoreRequest, request: Request):
    result = request.app.state.countries.get(profile.economy)
    if result is None:
        raise HTTPException(422, "Unknown economy")
    try:
        return request.app.state.scorer.score(profile, result.access_score)
    except Exception as exc:
        logger.exception("Could not score GreenGap profile")
        raise HTTPException(503, "Scoring is temporarily unavailable") from exc


@app.get("/api/meta", response_model=Meta)
def meta(request: Request):
    return {
        "features": {
            "economies": sorted(request.app.state.countries),
            "education": ["primary_or_less", "secondary", "tertiary"],
            "gender": ["female", "male"],
            "income_quintile": [1, 2, 3, 4, 5],
        },
        "model_metrics": request.app.state.scorer.metrics,
        "index_weights": INDEX_WEIGHTS,
    }
