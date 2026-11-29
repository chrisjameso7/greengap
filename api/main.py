import logging
from statistics import median
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import TypeAdapter

from .schemas import (
    Country, CountryDataset, CountryDetail, Health, Meta, QuadrantThresholds,
    ScoreRequest, ScoreResponse,
)
from .scoring import Scorer
from .weights import INDEX_WEIGHTS

logger = logging.getLogger(__name__)
DATA = Path(__file__).resolve().parents[1] / "data" / "processed" / "country_scores.json"


@asynccontextmanager
async def lifespan(app: FastAPI):
    raw = DATA.read_bytes()
    if raw.lstrip().startswith(b"["):
        records = TypeAdapter(list[CountryDetail]).validate_json(raw)
        if not records:
            raise ValueError("Country data must contain at least one record")
        dataset = CountryDataset(
            countries=records, data_status="synthetic",
            quadrant_thresholds=QuadrantThresholds(
                access=median(record.access_score for record in records),
                green_readiness=median(record.green_score for record in records),
            ),
        )
    else:
        dataset = CountryDataset.model_validate_json(raw)
    records = dataset.countries
    for record in records:
        if record.account_ownership is None:
            record.account_ownership = record.actual_access
    countries = {record.iso3: record for record in records}
    if not records or len(countries) != len(records):
        raise ValueError("Country data must contain unique ISO3 records")
    app.state.countries = countries
    app.state.dataset = dataset
    app.state.scorer = Scorer()
    known = app.state.scorer.known_economies()
    # Economies the model can score: all of them for the heuristic, else those it was trained on.
    app.state.scorable = sorted(countries if known is None else set(countries) & known)
    yield


app = FastAPI(title="GreenGap API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)


@app.get("/api/health", response_model=Health)
def health(request: Request):
    return {"status": "ok", "model_loaded": request.app.state.scorer.model is not None}


@app.get("/api/countries", response_model=list[Country], response_model_exclude_none=True)
def countries(request: Request):
    return list(request.app.state.countries.values())


@app.get("/api/countries/{iso3}", response_model=CountryDetail, response_model_exclude_none=True)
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
    if profile.economy not in request.app.state.scorable:
        raise HTTPException(422, "Scoring is not available for this economy")
    try:
        return request.app.state.scorer.score(profile, result.access_score)
    except Exception as exc:
        logger.exception("Could not score GreenGap profile")
        raise HTTPException(503, "Scoring is temporarily unavailable") from exc


@app.get("/api/meta", response_model=Meta, response_model_exclude_none=True)
def meta(request: Request):
    return {
        "features": {
            "economies": request.app.state.scorable,
            "education": ["primary_or_less", "secondary", "tertiary"],
            "gender": ["female", "male"],
            "income_quintile": [1, 2, 3, 4, 5],
        },
        "model_metrics": request.app.state.scorer.metrics,
        "index_weights": INDEX_WEIGHTS,
        "data_status": request.app.state.dataset.data_status,
        "quadrant_thresholds": request.app.state.dataset.quadrant_thresholds,
    }
