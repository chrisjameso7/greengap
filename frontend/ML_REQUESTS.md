# Frontend → ML: what the app still needs from the model

**From:** frontend (`frontend/` on the `frontend` branch)
**For:** Leon (Findex microdata, model training)
**Checked against:** `greengap-backend` @ `94def72`. Its README section "Model handoff" is the technical spec, and this note follows it.
**Deadline:** Mon 30 Nov, 9 PM Lagos. Items are in priority order, so the first one alone already makes the demo "live".

## Where things stand

The app is fully wired to the API, but every model-driven number is a placeholder today:

| What the user sees | Today | Comes from |
| --- | --- | --- |
| Score a profile: likelihood, band, "Why this score" | Backend's rule-based baseline | Item 1 |
| Nav chip on the Score page | "Demo model" | Item 1 (turns into "Model live") |
| AUC 0.84 / F1 0.79 on the Overview and Method pages | Placeholder, labelled "Placeholder metrics" | Item 1 |
| Country page: "Account ownership: model vs actual" | Synthetic | Item 2 |
| Country page: "What moves access here" (SHAP) | Synthetic, 5 of 28 countries | Item 3 |

Nothing from the ML side is in the repo yet: `notebooks/` has only a README, and `api/artifacts/` is empty.

---

## 1. The model artifact (most important)

A trusted `model.joblib` for `api/artifacts/`, serialised as a **dictionary**. A bare model loads, but its metrics stay marked as placeholders.

```python
joblib.dump({
    "model": pipeline,            # fitted; preprocessing included
    "metrics": {
        "model_type": "LightGBM",  # shown in the UI as-is
        "auc": 0.0,                # held-out
        "f1": 0.0,                 # held-out
        "test_n": 0,               # held-out size in adults (optional, shown in the UI)
    },
    "reference": {...},            # optional: the baseline profile for SHAP (see Q3)
}, "model.joblib")
```

The backend's requirements:
- `predict_proba` on a pandas DataFrame with exactly these nine columns and raw values. The pipeline must do its own encoding.

  | Column | Values |
  | --- | --- |
  | `economy` | uppercase ISO3, e.g. `"NGA"` |
  | `age` | int, 15–120 |
  | `gender` | `"female"` \| `"male"` |
  | `education` | `"primary_or_less"` \| `"secondary"` \| `"tertiary"` |
  | `income_quintile` | int, 1–5 |
  | `employed`, `urban`, `has_mobile`, `has_internet` | bool |
- `classes_` contains `1`, and `1` is the positive class (has an account).
- It must be trained with library versions the API can load: `scikit-learn>=1.5`, `lightgbm>=4.5`, `pandas>=2.2`. Please tell us the exact versions you used.
- **Delivery:** `*.joblib` is git-ignored, so send the file directly (or attach it to a release). It also has to be inside the Docker image or on the server at deploy time.

The economies the frontend offers are the 28 in the current dataset, so the model must accept each of those ISO3 codes.

## 2. Country-level predicted access

One number per economy: the **survey-weighted mean of the model's predicted probability × 100**, on held-out respondents. Supply it as the `predicted_access` column of `findex.csv`, and the backend's builder publishes it. It powers the "model vs actual" tile and the "N pts underserved" line, which is the core Green Gap story on each country page.

## 3. Country-level drivers (mean SHAP)

For as many economies as possible, the mean **signed** SHAP effect per feature on the **probability scale**, survey-weighted, as `driver_<feature>` columns in `findex.csv` (e.g. `driver_has_mobile = 0.12` means +12 pts). The feature names are the nine column names above. These feed "What moves access here". The panel only appears for countries that have drivers, so wider coverage directly fills the app.

## 4. (Optional) Overview headline: "Biggest single lever"

The design has a card saying, e.g., *"Owning a phone adds +12 pts to predicted access across Green Gap countries"*. It's hidden in live mode because no endpoint serves it. If you can compute **the feature with the largest mean positive SHAP across Green Gap countries, and its size in pts**, the backend can add it to `/api/meta` and the card comes back.

## 5. (Optional, for the Method page) Honest caveats

One or two lines on known weak spots, e.g. AUC by region or by gender, or economies with thin samples. The Method page already has a Limitations section where these would go.

---

## Questions

1. **Target.** Is the label "has an account at a financial institution *or* mobile money" (Findex account ownership)? The Score page compares each profile with the country's actual account ownership, so the target should be the same measure.
2. **Feature mapping.** Can each of the nine inputs be built from the Findex microdata for every economy? Urban/rural in particular may not be available for every survey. How are missing values handled at training time?
3. **SHAP reference.** The API explains each score against **one fixed reference profile**. Today that is NGA, age 30, female, secondary, quintile 3, employed, urban, phone and internet. Which reference do you want? We'll label "Why this score" to match, e.g. "vs a typical adult" or "vs the reference profile".
4. **Calibration.** The UI shows the probability as a "likelihood %" and uses bands at 0.35 and 0.70. Are the probabilities calibrated? If training used class weights or resampling, a calibration step (or a note) would keep those percentages honest.
5. **F1 threshold.** What decision threshold is the reported F1 computed at? It's useful for the Method page.

Once item 1 lands in `api/artifacts/`, the frontend needs no change: the chip turns into "Model live", the placeholder labels disappear, and the real metrics show up automatically. The same goes for items 2 and 3 once they're in `findex.csv` and the backend rebuilds the dataset with `--data-status real`.
