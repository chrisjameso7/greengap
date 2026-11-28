# Data sources and CSV inputs

Prepare UTF-8 CSVs with one row per ISO 3166-1 alpha-3 economy and the following headers. Provider exports vary by edition and often arrive in long or multi-year format. Filter to the chosen year and population or firm sample, then pivot and rename into these headers before running the pipeline. Exclude regional aggregates and retain the vintage and series definitions used for each extract.

| File | Required columns | Source |
| --- | --- | --- |
| `findex.csv` | `iso3,name,region,adult_population,account_ownership_pct,mobile_money_pct` | [World Bank Global Findex 2025](https://www.worldbank.org/en/publication/globalfindex) |
| `imf_fas.csv` | `iso3,branches_per_100k,mobile_agents_per_100k` | [IMF Financial Access Survey](https://data.imf.org/en/datasets/IMF.STA:FAS) |
| `enterprise_surveys.csv` | `iso3,sme_loan_access_pct,firms_energy_mgmt_pct` | [World Bank Enterprise Surveys](https://www.enterprisesurveys.org/en/data) |
| `wdi.csv` | `iso3,renewable_energy_pct,co2_per_gdp` | [World Development Indicators](https://databank.worldbank.org/source/world-development-indicators) |

- Use national adult estimates for account ownership and mobile-money account ownership. Supply the matching population aged 15+ as a positive whole count, from the survey reference or a compatible population source.
- Use commercial bank branches and mobile-money agent outlets per 100,000 adults. Use the same outlet series across economies.
- Derive the SME loan-access and firm energy-management percentages from documented Enterprise Survey variables and survey weights. Use comparable definitions across countries. Leave missing indicators blank and record the coverage of the selected modules.
- Use renewable energy as a percent of total final energy consumption and a single consistent CO₂-per-GDP unit across all economies.
- Supply percentages on a 0–100 scale. Blank or omitted observations are excluded from the scoring cohort. Use zero only for an observed zero.
- Optional Findex extract columns are `predicted_access` (survey-weighted country mean of positive-class model probabilities multiplied by 100) and `unlock_insight` (a reviewed country-specific recommendation).

The checked-in output uses synthetic demo inputs. Keep raw datasets and microdata local.
