# GreenGap — Machine Learning Handoff

## 1. Model overview
- Model: LightGBM binary classification pipeline
- Dataset: World Bank Global Findex 2025
- Survey round: 2024
- Training observations: 144,090
- Economies: 140
- Target: account
- Positive class: 1 (account ownership)

The model predicts the probability that an individual owns an account at a financial institution or through mobile money.

## 2. Backend artifacts
- Model: api/artifacts/model.joblib
- Country dataset: data/outputs/findex.csv

Load the model:

    import joblib
    artifact = joblib.load('api/artifacts/model.joblib')
    model = artifact['model']

The artifact is a dictionary in the shape the backend's loader validates:
- `model`: the fitted pipeline.
- `metrics`: only `model_type`, `auc`, `f1` and `test_n`. The backend rejects any other key.
- `info`: everything else (the other evaluation metrics, dataset details and library versions).

There is no `reference` key, so the backend explains scores against its default reference profile. If one is added, it must be a full score request with all nine fields.

## 3. Input contract
Pass a pandas DataFrame with exactly these nine columns in this order:
1. economy — uppercase ISO3 code
2. age — integer
3. gender — female or male
4. education — primary_or_less, secondary, or tertiary
5. income_quintile — integer 1 to 5
6. employed — boolean
7. urban — boolean
8. has_mobile — boolean
9. has_internet — boolean

Preprocessing is included in the saved pipeline. Do not independently encode or scale these fields.

## 4. Prediction example
    import joblib
    import pandas as pd
    artifact = joblib.load('api/artifacts/model.joblib')
    model = artifact['model']
    sample = pd.DataFrame([{'economy':'KEN', 'age':30, 'gender':'female', 'education':'secondary', 'income_quintile':3, 'employed':True, 'urban':True, 'has_mobile':True, 'has_internet':True}])
    probabilities = model.predict_proba(sample)
    positive_index = list(model.classes_).index(1)
    account_probability = probabilities[0, positive_index]

The returned probability is between 0 and 1. Multiply by 100 to express it as a percentage.

## 5. Held-out test performance
Survey-weighted metrics from a 20% respondent-level holdout (28,818 observations):
- ROC-AUC: 0.8820
- F1: 0.8768
- Accuracy: 0.8204
- Precision: 0.8543
- Recall: 0.9005

The final production pipeline was retrained on the full dataset. These metrics describe the earlier held-out evaluation, not an independent evaluation of the full-data model.

## 6. Country CSV fields
- iso3 (renamed from economy, to match the backend's inputs)
- predicted_access
- actual_access
- respondents
- prediction_gap
- driver_age
- driver_gender
- driver_education
- driver_income_quintile
- driver_employed
- driver_urban
- driver_has_mobile
- driver_has_internet
- shap_sample_n

Access estimates are survey-weighted percentages (0–100). Driver values are preliminary, survey-weighted mean signed SHAP contributions in probability units (0.0775 = 7.75 percentage points), as the backend's dataset builder requires values between −1 and 1. The SHAP sample contains 2,000 respondents across 140 economies, so driver estimates should not be treated as stable national rankings or causal effects.

## 7. Important limitations
- Evaluation used a random respondent-level split, not a country-held-out or temporal evaluation.
- Full-data country estimates are fitted descriptive estimates, not independent out-of-sample predictions.
- SHAP explains model predictions, not causal relationships.
- Missing input values are handled by pipeline imputation.
- The model predicts financial account ownership, not green investment or sustainability behaviour.
- Green readiness is a separate country-level indicator, not an individual-level characteristic.

## 8. Environment
- Python 3.12.10
- pandas 3.1.1
- NumPy 2.5.5
- scikit-learn 1.9.1
- LightGBM 4.7.0
- SHAP 0.54.1
- joblib 1.6.0

Use compatible package versions when loading the serialized model.