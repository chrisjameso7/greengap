# Frontend → ML: what the app still needs from the model

**From:** frontend (`frontend/` on the `frontend` branch)
**For:** Leon (Findex microdata, model training)
**Checked against:** `greengap-backend` @ `94def72` and PR #1 `leon/ml-pipeline` @ `21bd3b3`. The backend README section "Model handoff" is the technical spec.
**Deadline:** Mon 30 Nov, 9 PM Lagos. Items are in priority order, so the first one alone already makes the demo "live".

---

## Review of PR #1 (`leon/ml-pipeline` @ `21bd3b3`)

Thanks, Leon. This is solid work. We loaded `model.joblib` safely (it references only sklearn, numpy and LightGBM classes), plugged it into the backend locally with your exact library versions, and ran the whole app against it.

### What works ✅
- **The model is good.** With the wrapper fix below, the backend loads it, `/api/health` shows `model_loaded: true`, and the app shows "Model live" with your metrics (AUC 0.882, F1 0.877, test n 28,818). Scoring takes about 7 ms, and results behave sensibly: the example Nigerian profile scores 66%, internet raises it to 87%, no phone lowers it to 34%, and Kenya and Sweden score over 90%.
- **Inputs match the API exactly:** the same nine fields and values, with encoding inside the pipeline.
- **Real account ownership** (`actual_access`) for 140 economies, and `predicted_access` within 1.9 pts of it everywhere.
- **The handoff doc and limitations are clear.** We'll reuse the limitations on the Method page.

### Update: items 1, 2 and 4 are fixed on branch `ml-pipeline-fixes` (`bc77c1e`)
That branch is Leon's commit plus one fix commit:
- **Item 1:** model wrapper re-saved. Identical predictions; the backend's loader accepts it with real metrics.
- **Item 2:** drivers in probability units, `economy` → `iso3`.
- **Item 4:** `data/processed/` no longer ignored.

Leon can merge it into `leon/ml-pipeline`, or the team can merge it instead of PR #1. **Item 3 (recomputing the drivers on more respondents) still needs Leon**, because it needs the raw microdata. Until then, the drivers are fine to ship to the backend but too noisy to present as findings. The rebase onto `greengap-backend` (item 4, first bullet) still happens at merge time.

### Must fix before merging ❌

**1. The backend rejects the artifact as delivered and silently falls back to the demo scorer.** Its loader validates two keys strictly:
- `reference` must be a full score request (the nine fields) or be left out. Yours holds dataset metadata, so validation fails with 18 errors.
- `metrics` may only contain `model_type`, `auc`, `f1` and `test_n`. `accuracy`, `precision`, `recall`, `evaluation` and `survey_weighted` are rejected.

Re-save with the metadata under its own key; the loader ignores other top-level keys:
```python
joblib.dump({
    "model": pipeline,
    "metrics": {"model_type": "LightGBM", "auc": 0.882, "f1": 0.8768, "test_n": 28818},
    "info": {...},       # dataset details, extra metrics, versions: anything else
    # "reference": {...} # optional: a full score request, see question 3 below
}, "api/artifacts/model.joblib")
```
We tested exactly this. It loads and works.

**2. The driver values in `findex.csv` must be in probability units.** They're in percentage points (e.g. 7.75), but the backend's dataset builder only accepts −1 to 1, so 553 of the 1,120 values would be rejected. Divide by 100 (7.75 → 0.0775).

**3. The drivers need many more respondents.** SHAP was run on 2,000 respondents in total, a median of **14 per economy** (as few as 5). At that size the signs are noise. For example, Nigeria's row says owning a phone *lowers* access by 5 pts. The app would show these as "What moves access here" on every country page. TreeSHAP on LightGBM is fast, so please run it on all respondents, or at least about 300 per economy, before we publish drivers.

**4. Repo hygiene, so the merge is clean:**
- The PR is based on the initial commit, but the backend lives on `greengap-backend`, which hasn't been merged into `main` yet. Both branches add a `.gitignore`, so they'll conflict. Easiest fix: merge `greengap-backend` into `main` first, then rebase this PR on it.
- Your `.gitignore` ignores `data/processed/`, but the backend commits `data/processed/country_scores.json`, so future rebuilds would be silently ignored. Please drop that line.
- In `findex.csv`, `economy` should be named `iso3` to match the backend's inputs.

### Still open (answers welcome, not blocking)
- **SHAP reference profile:** none was supplied, so the backend explains every score against its default: a 30-year-old urban woman in Nigeria with secondary education, quintile 3, employed, with phone and internet. Pakistan profiles therefore show "Living in Pakistan −29 pts" (relative to Nigeria). Is that the baseline you want? A "typical adult" profile may read better.
- **Calibration:** the UI shows probabilities as "likelihood %". Are they calibrated?
- **F1 threshold:** which decision threshold was used (0.5?)
- **Metrics vs served model:** the served model was refit on all data, while the metrics come from the earlier 80/20 split. Fine, and we'll say so on the Method page.
- **Rwanda:** it isn't in the Findex 2025 sample, but the backend's demo dataset offers it. The model scores it with no country effect. Backend to decide (drop it, or use real data only).
- **Biggest single lever (optional):** not provided. The Overview card stays hidden, which is fine.

---

## Original request (29 Nov)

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
