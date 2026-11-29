from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

ISO3 = Annotated[str, Field(pattern=r"^[A-Z]{3}$")]
Percent = Annotated[float, Field(ge=0, le=100)]
Probability = Annotated[float, Field(ge=0, le=1)]
Finite = Annotated[float, Field(allow_inf_nan=False)]
Gender = Literal["female", "male"]
Education = Literal["primary_or_less", "secondary", "tertiary"]
Quintile = Annotated[int, Field(ge=1, le=5)]
DataStatus = Literal["synthetic", "real"]
Quadrant = Literal["Green Gap", "Green Leaders", "Access First", "Emerging Base"]


class Schema(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class Health(Schema):
    status: Literal["ok"]
    model_loaded: bool


class QuadrantThresholds(Schema):
    access: Percent
    green_readiness: Percent


class Factor(Schema):
    feature: Literal[
        "economy", "age", "gender", "education", "income_quintile",
        "employed", "urban", "has_mobile", "has_internet",
    ]
    effect: Annotated[float, Field(ge=-1, le=1)]


class ExclusionGroup(Schema):
    label: str
    value: Percent


GroupPair = Annotated[list[ExclusionGroup], Field(min_length=2, max_length=2)]


class Exclusion(Schema):
    gender: GroupPair | None = None
    location: GroupPair | None = None
    income: GroupPair | None = None


class Country(Schema):
    iso3: ISO3
    name: str
    region: str
    access_score: Percent
    green_score: Percent
    quadrant: Quadrant
    unbanked_adults: Annotated[int, Field(ge=0)]

    account_ownership: Percent | None = None
    borrowed_formal: Percent | None = None
    income_group: str | None = None


class CountryDetail(Country):
    indicators: dict[str, Finite]
    predicted_access: Percent
    actual_access: Percent
    unlock_insight: str

    drivers: Annotated[list[Factor], Field(min_length=1, max_length=9)] | None = None
    exclusion: Exclusion | None = None
    green_ready_unbanked: Annotated[int, Field(ge=0)] | None = None


class CountryDataset(Schema):
    data_status: DataStatus
    quadrant_thresholds: QuadrantThresholds
    countries: Annotated[list[CountryDetail], Field(min_length=1)]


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
    test_n: Annotated[int, Field(gt=0)] | None = None


class IndexWeights(Schema):
    access: dict[str, Probability]
    green_readiness: dict[str, Probability]


class Meta(Schema):
    features: Features
    model_metrics: ModelMetrics
    index_weights: IndexWeights
    data_status: DataStatus
    quadrant_thresholds: QuadrantThresholds
