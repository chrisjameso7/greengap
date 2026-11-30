"""Build GreenGap country data from tidy country-level source extracts."""

import argparse
import json
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from api.schemas import CountryDataset, CountryDetail, DataStatus, ScoreRequest
from api.weights import INDEX_WEIGHTS

FINDEX = ("account_ownership_pct", "mobile_money_pct")
FAS = ("branches_per_100k", "mobile_agents_per_100k")
ENTERPRISE = ("sme_loan_access_pct", "firms_energy_mgmt_pct")
WDI = ("renewable_energy_pct", "co2_per_gdp")
INDICATORS = FINDEX + FAS + ENTERPRISE + WDI
EXCLUSION_SPLITS = {
    "gender": (("men_pct", "Men"), ("women_pct", "Women")),
    "location": (("urban_pct", "Urban"), ("rural_pct", "Rural")),
    "income": (("richest_60_pct", "Richest 60%"), ("poorest_40_pct", "Poorest 40%")),
}
EXCLUSION_COLUMNS = tuple(column for groups in EXCLUSION_SPLITS.values() for column, _ in groups)
DRIVER_COLUMNS = {f"driver_{feature}": feature for feature in ScoreRequest.model_fields}
OPTIONAL_FINDEX = (
    "predicted_access", "unlock_insight", "borrowed_formal_pct", "income_group",
    "green_ready_unbanked", *EXCLUSION_COLUMNS, *DRIVER_COLUMNS,
)


def read_source(path: Path, required: tuple[str, ...], optional: tuple[str, ...] = ()) -> pd.DataFrame:
    frame = pd.read_csv(path, encoding="utf-8-sig", dtype={"iso3": "string"})
    missing = set(("iso3", *required)) - set(frame.columns)
    if missing:
        raise ValueError(f"{path.name}: missing columns {', '.join(sorted(missing))}")
    frame["iso3"] = frame["iso3"].str.strip().str.upper()
    if not frame["iso3"].str.fullmatch(r"[A-Z]{3}", na=False).all() or frame["iso3"].duplicated().any():
        raise ValueError(f"{path.name}: expected unique ISO3 country codes")
    columns = [*required, *(name for name in optional if name in frame)]
    for column in columns:
        if column in {"name", "region", "unlock_insight", "income_group"}:
            frame[column] = frame[column].astype("string").str.strip().replace("", pd.NA)
            continue
        numeric = pd.to_numeric(frame[column], errors="raise")
        present = numeric.dropna()
        lower, upper = (-1, 1) if column in DRIVER_COLUMNS else (0, np.inf)
        if not np.isfinite(present).all() or not present.between(lower, upper).all():
            raise ValueError(f"{path.name}: invalid values in {column}")
        if (column.endswith("_pct") or column == "predicted_access") and (present > 100).any():
            raise ValueError(f"{path.name}: {column} must be on a 0–100 scale")
        if column == "adult_population" and ((present <= 0) | (present % 1 != 0)).any():
            raise ValueError(f"{path.name}: adult_population must contain positive whole counts")
        if column == "green_ready_unbanked" and (present % 1 != 0).any():
            raise ValueError(f"{path.name}: {column} must contain whole counts")
        frame[column] = numeric
    return frame.set_index("iso3")[columns]


def normalize(series: pd.Series) -> pd.Series:
    lower, upper = series.min(), series.max()
    if lower == upper:
        return pd.Series(50.0, index=series.index)
    return (series - lower) / (upper - lower) * 100


def build(raw_dir: Path, data_status: DataStatus) -> CountryDataset:
    source_frames = [
        read_source(raw_dir / "findex.csv", ("name", "region", "adult_population", *FINDEX),
                    OPTIONAL_FINDEX),
        read_source(raw_dir / "imf_fas.csv", FAS),
        read_source(raw_dir / "enterprise_surveys.csv", ENTERPRISE),
        read_source(raw_dir / "wdi.csv", WDI),
    ]
    merged = pd.concat(source_frames, axis=1)
    required = ["name", "region", "adult_population", *INDICATORS]
    data = merged.dropna(subset=required).sort_index()
    excluded = merged.index.difference(data.index)
    if len(excluded):
        print(f"Excluded countries with incomplete source data: {', '.join(excluded)}", file=sys.stderr)
    if data.empty:
        raise ValueError("No countries have complete indicator data")

    scaled = data[list(INDICATORS)].apply(normalize)
    scaled["co2_per_gdp"] = 100 - scaled["co2_per_gdp"]
    borrowing = data.get("borrowed_formal_pct")
    borrowing_scaled = normalize(borrowing.dropna()) if borrowing is not None else None
    access_weights = INDEX_WEIGHTS["access"]
    green_weights = INDEX_WEIGHTS["green_readiness"]
    access = (
        scaled["account_ownership_pct"] * access_weights["findex_account_ownership"]
        + scaled[list(FAS)].mean(axis=1) * access_weights["imf_branches_and_agents"]
        + scaled["sme_loan_access_pct"] * access_weights["sme_credit_access"]
    ).round(1)
    green = (
        scaled["firms_energy_mgmt_pct"] * green_weights["firms_energy_management"]
        + scaled["renewable_energy_pct"] * green_weights["renewable_energy_share"]
        + scaled["co2_per_gdp"] * green_weights["co2_intensity_inverted"]
    ).round(1)
    median_access, median_green = access.median(), green.median()
    quadrants = {
        (False, True): "Green Gap",
        (True, True): "Green Leaders",
        (True, False): "Access First",
        (False, False): "Emerging Base",
    }
    rows = []
    for iso3, row in data.iterrows():
        quadrant = quadrants[access[iso3] >= median_access, green[iso3] >= median_green]
        insight = row.get("unlock_insight")
        if pd.isna(insight):
            weakest = scaled.loc[iso3, ["account_ownership_pct", *FAS, "sme_loan_access_pct"]].idxmin()
            insight = {
                "account_ownership_pct": "Pilot low-fee transaction accounts with simplified onboarding.",
                "branches_per_100k": "Extend formal banking coverage through shared service points.",
                "mobile_agents_per_100k": "Expand agent coverage and improve cash and float availability.",
                "sme_loan_access_pct": "Pilot cash-flow underwriting and guarantees for small businesses.",
            }[weakest]
        actual = float(row["account_ownership_pct"])
        prediction = row.get("predicted_access")
        indicators = {metric: float(row[metric]) for metric in INDICATORS}
        indicators.update({
            f"{metric}_normalized": round(float(scaled.at[iso3, metric]), 3) for metric in INDICATORS
        })
        borrowed = row.get("borrowed_formal_pct")
        if borrowing_scaled is not None and iso3 in borrowing_scaled.index:
            indicators["borrowed_formal_pct"] = float(borrowed)
            indicators["borrowed_formal_pct_normalized"] = round(float(borrowing_scaled.at[iso3]), 3)
        income = row.get("income_group")
        green_ready = row.get("green_ready_unbanked")
        unbanked = round(int(row["adult_population"]) * (1 - actual / 100))
        if pd.notna(green_ready) and green_ready > unbanked:
            raise ValueError(f"{iso3}: green_ready_unbanked exceeds unbanked_adults")
        drivers = [
            {"feature": feature, "effect": float(row[column])}
            for column, feature in DRIVER_COLUMNS.items() if pd.notna(row.get(column))
        ]
        drivers.sort(key=lambda driver: abs(driver["effect"]), reverse=True)
        exclusion = {
            split: [{"label": label, "value": float(row[column])} for column, label in groups]
            for split, groups in EXCLUSION_SPLITS.items()
            if all(pd.notna(row.get(column)) for column, _ in groups)
        }
        country = CountryDetail(
            iso3=iso3, name=row["name"], region=row["region"], access_score=float(access[iso3]),
            green_score=float(green[iso3]), quadrant=quadrant,
            unbanked_adults=unbanked,
            account_ownership=actual, borrowed_formal=None if pd.isna(borrowed) else float(borrowed),
            income_group=None if pd.isna(income) else income,
            green_ready_unbanked=None if pd.isna(green_ready) else int(green_ready),
            drivers=drivers or None, exclusion=exclusion or None,
            indicators=indicators, predicted_access=actual if pd.isna(prediction) else float(prediction),
            actual_access=actual, unlock_insight=insight,
        )
        rows.append(country)
    return CountryDataset(
        countries=rows, data_status=data_status,
        quadrant_thresholds={"access": float(median_access), "green_readiness": float(median_green)},
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, default=ROOT / "data" / "raw")
    parser.add_argument("--output", type=Path, default=ROOT / "data" / "processed" / "country_scores.json")
    parser.add_argument("--data-status", choices=("synthetic", "real"), default="synthetic",
                        help="Mark verified source data as real (default: synthetic).")
    args = parser.parse_args()
    try:
        dataset = build(args.raw_dir, args.data_status)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(mode="w", encoding="utf-8", dir=args.output.parent, delete=False) as stream:
            temporary = Path(stream.name)
        try:
            payload = dataset.model_dump(exclude_none=True)
            temporary.write_text(json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
                                 encoding="utf-8")
            temporary.replace(args.output)
        finally:
            temporary.unlink(missing_ok=True)
    except (OSError, ValueError, pd.errors.ParserError) as exc:
        parser.exit(1, f"Country score build failed: {exc}\n")
    print(f"Wrote {len(dataset.countries)} countries to {args.output}")


if __name__ == "__main__":
    main()
