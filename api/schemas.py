from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

ISO3 = Annotated[str, Field(pattern=r"^[A-Z]{3}$")]
Percent = Annotated[float, Field(ge=0, le=100)]
Probability = Annotated[float, Field(ge=0, le=1)]
Finite = Annotated[float, Field(allow_inf_nan=False)]
Gender = Literal["female", "male"]
Education = Literal["primary_or_less", "secondary", "tertiary"]
Quintile = Annotated[int, Field(ge=1, le=5)]
Quadrant = Literal["Green Gap", "Green Leaders", "Access First", "Emerging Base"]


class Schema(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class Health(Schema):
    status: Literal["ok"]
    model_loaded: bool


class Country(Schema):
    iso3: ISO3
    name: str
    region: str
    access_score: Percent
    green_score: Percent
    quadrant: Quadrant
    unbanked_adults: Annotated[int, Field(ge=0)]


class CountryDetail(Country):
    indicators: dict[str, Finite]
    predicted_access: Percent
    actual_access: Percent
    unlock_insight: str


class ScoreRequest(Schema):
    economy: ISO3
    age: Annotated[int, Field(ge=15, le=120)]
    gender: Gender
    education: Education
    income_quintile: Quintile
    employed: bool
    urban: bool
    has_mobile: bool
    has_internet: bool


class Factor(Schema):
    feature: str
    effect: Annotated[float, Field(ge=-1, le=1)]


class ScoreResponse(Schema):
    probability: Probability
    band: Literal["low", "medium", "high"]
    top_factors: Annotated[list[Factor], Field(min_length=4, max_length=4)]


class Features(Schema):
    economies: list[ISO3]
    education: list[Education]
    gender: list[Gender]
    income_quintile: list[Quintile]


class ModelMetrics(Schema):
    model_type: str
    auc: Probability
    f1: Probability
    is_mock: bool


class IndexWeights(Schema):
    access: dict[str, Probability]
    green_readiness: dict[str, Probability]


class Meta(Schema):
    features: Features
    model_metrics: ModelMetrics
    index_weights: IndexWeights
