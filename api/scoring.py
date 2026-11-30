import logging
from math import factorial, isfinite
from pathlib import Path
from typing import Any

from .schemas import ModelMetrics, ScoreRequest, ScoreResponse

logger = logging.getLogger(__name__)
MODEL_PATH = Path(__file__).resolve().parent / "artifacts" / "model.joblib"
DEMO_METRICS = ModelMetrics(
    model_type="LightGBM (Baseline: Logistic Regression)", auc=0.84, f1=0.79, is_mock=True
)


def heuristic(profile: ScoreRequest, country_access: float) -> tuple[float, dict[str, float]]:
    effects = {
        "economy": (country_access - 44.2) * 0.004,
        "age": min(0.04, max(-0.06, (profile.age - 30) * 0.002)),
        "gender": 0.0,
        "education": {"primary_or_less": -0.05, "secondary": 0.0, "tertiary": 0.06}[profile.education],
        "income_quintile": {1: -0.11, 2: -0.07, 3: 0.0, 4: 0.05, 5: 0.10}[profile.income_quintile],
        "employed": 0.02 if profile.employed else -0.04,
        "urban": 0.06 if profile.urban else -0.09,
        "has_mobile": 0.08 if profile.has_mobile else -0.12,
        "has_internet": 0.07 if profile.has_internet else -0.14,
    }
    return min(0.99, max(0.01, 0.42 + sum(effects.values()))), effects


class Scorer:
    def __init__(self, path: Path = MODEL_PATH) -> None:
        self.model: Any = None
        self.positive_index = 0
        self.metrics = DEMO_METRICS
        self.reference: dict = ScoreRequest(
            economy="NGA", age=30, gender="female", education="secondary",
            income_quintile=3, employed=True, urban=True, has_mobile=True, has_internet=True,
        ).model_dump()
        if not path.is_file():
            return

        try:
            import joblib

            artifact = joblib.load(path)
            if isinstance(artifact, dict):
                model = artifact["model"]
                reference = ScoreRequest.model_validate(artifact.get("reference", self.reference))
                metrics = ModelMetrics.model_validate({**artifact["metrics"], "is_mock": False})
            else:
                model = artifact
                reference = ScoreRequest.model_validate(self.reference)
                metrics = DEMO_METRICS
            self.positive_index = list(model.classes_).index(1)
            self._predict([reference.model_dump()], model)
        except Exception as exc:
            # Fail loudly: an artifact that is present but unusable must not silently
            # fall back to the heuristic (that is how a malformed wrapper slipped through).
            raise RuntimeError(f"Found {path} but could not load it as a GreenGap model") from exc
        self.reference = reference.model_dump()
        self.metrics = metrics
        self.model = model

    def known_economies(self) -> set[str] | None:
        """ISO3 codes the loaded model was trained on, when its pipeline exposes them
        (a fitted encoder with categories_ on the 'economy' column). None = no restriction."""
        if self.model is None:
            return None
        steps = getattr(self.model, "steps", [(None, self.model)])
        for _, step in steps:
            for _, transformer, columns in getattr(step, "transformers_", []):
                if isinstance(columns, str) or "economy" not in list(columns):
                    continue
                for _, part in getattr(transformer, "steps", [(None, transformer)]):
                    categories = getattr(part, "categories_", None)
                    if categories is not None:
                        return {str(code) for code in categories[list(columns).index("economy")]}
        return None

    def _predict(self, rows: list[dict], model: Any) -> list[float]:
        import pandas as pd

        probabilities = [
            float(row[self.positive_index])
            for row in model.predict_proba(pd.DataFrame(rows, columns=list(self.reference)))
        ]
        if len(probabilities) != len(rows) or any(
            not isfinite(value) or not 0 <= value <= 1 for value in probabilities
        ):
            raise ValueError("Model returned invalid probabilities")
        return probabilities

    def _model_score(self, profile: ScoreRequest) -> tuple[float, dict[str, float]]:
        # Exact Shapley contributions against one reference profile, in probability units.
        values = profile.model_dump()
        features = [key for key in values if values[key] != self.reference[key]]
        count = len(features)
        rows = [
            {**self.reference, **{
                key: values[key] for index, key in enumerate(features) if mask & (1 << index)
            }}
            for mask in range(1 << count)
        ]
        probabilities = self._predict(rows, self.model)
        effects = dict.fromkeys(values, 0.0)
        for index, key in enumerate(features):
            bit = 1 << index
            for mask in range(1 << count):
                if mask & bit:
                    continue
                size = mask.bit_count()
                weight = factorial(size) * factorial(count - size - 1) / factorial(count)
                effects[key] += weight * (probabilities[mask | bit] - probabilities[mask])
        return probabilities[-1], effects

    def score(self, profile: ScoreRequest, country_access: float) -> ScoreResponse:
        if self.model is None:
            probability, effects = heuristic(profile, country_access)
        else:
            probability, effects = self._model_score(profile)
        probability = round(probability, 4)
        band = "low" if probability < 0.35 else "medium" if probability < 0.70 else "high"
        ranked = sorted(effects, key=lambda feature: abs(effects[feature]), reverse=True)[:4]
        ranked.sort(key=effects.__getitem__)
        return ScoreResponse(
            probability=probability,
            band=band,
            top_factors=[{"feature": feature, "effect": round(effects[feature], 4)} for feature in ranked],
        )
