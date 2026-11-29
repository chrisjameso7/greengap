# GreenGap — frontend

Next.js (App Router) + TypeScript + Tailwind CSS. No component, chart or map library: charts are divs and SVG, and the map is an inline SVG built from `public/data/world.json`.

## Run

Requires Node 20+ (tested on Node 22).

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000
```

Other scripts:

| Script              | What it does                    |
| ------------------- | ------------------------------- |
| `npm run build`     | Production build                |
| `npm start`         | Serve the production build      |
| `npm run lint`      | ESLint (Next core-web-vitals + TS) |
| `npm run typecheck` | `tsc --noEmit`                  |

## Environment variables

Copy `.env.example` to `.env.local` and edit it.

| Variable                | Default | Meaning |
| ----------------------- | ------- | ------- |
| `NEXT_PUBLIC_API_URL`   | empty   | Base URL of the FastAPI backend, without a trailing slash, e.g. `https://api.greengap.app`. The app calls `${NEXT_PUBLIC_API_URL}/api/...`. |
| `NEXT_PUBLIC_USE_MOCKS` | `false` | Set to `true` to force mock data even when `NEXT_PUBLIC_API_URL` is set. |

`NEXT_PUBLIC_*` values are inlined at **build time**: restart `npm run dev`, or rebuild, after changing them.

## Mock vs live mode

| Mode | When | Data comes from |
| ---- | ---- | --------------- |
| **Mock** | `NEXT_PUBLIC_API_URL` is empty, or `NEXT_PUBLIC_USE_MOCKS=true` | `lib/mocks/*` — the sample data from `design-handoff/screens/`, plus generated profiles for every mock country |
| **Live** | `NEXT_PUBLIC_API_URL` is set and mocks are not forced | The FastAPI backend |

In mock mode the UI shows **"Illustrative data"** badges and footnotes, and the Score page's nav chip reads "Illustrative model". In live mode the badges stay while the backend reports `meta.data_status = "synthetic"`. The chip reads "Demo model" while `meta.model_metrics.is_mock` is true, and "Model live" once a trained model is loaded.

### Switching to the real API

Start the backend from the `greengap-backend` branch (see its README); it serves on `http://localhost:8000`. Then set one variable and restart:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

The backend already allows CORS from any origin.

## Where the API is wired

Everything goes through **`lib/api.ts`**. Pages never import mocks.

- `lib/config.ts` reads the env vars and decides the mode.
- `lib/api.ts` exposes `getCountries()`, `getCountry(iso3)`, `scoreProfile(body)` and `getMeta()`, and normalises every response.
- `lib/types.ts` is the API contract: types, units, and which fields are optional extensions.

| Endpoint | Returns |
| -------- | ------- |
| `GET /api/countries` | `Country[]` |
| `GET /api/countries/{iso3}` | `CountryDetail` |
| `POST /api/score` | `ScoreResponse` (body: `ScoreRequest`) |
| `GET /api/meta` | `Meta` |
| `GET /api/health` | `Health` |

The adapters in `lib/api.ts` follow the backend's `docs/API_CONTRACT.md`:
- **Quadrant labels:** `Green Gap`, `Green Leaders`, `Access First` and `Emerging Base` map to the UI's segments. A missing quadrant is computed from the scores.
- **Quadrant split:** the chart's blocks meet at `meta.quadrant_thresholds` (the backend's medians), via `quadrantSplit()`.
- **Indicators:** the flat `indicators` dict (`account_ownership_pct`, …, `*_normalized`) becomes the two indicator panels.
- **Units:** the backend's 0–100 percentages (`account_ownership`, `borrowed_formal`, `actual_access`, `predicted_access`, exclusion values) are always divided by 100.
- **Opportunity panel:** `unlock_insight` and `green_ready_unbanked` fill "Where capital should go".
- **Fallbacks:** peers are derived on the client when the API sends none. Driver and exclusion panels show only for countries that have that data.

What the frontend still needs from the API is listed in [`BACKEND_REQUESTS.md`](BACKEND_REQUESTS.md).

## Project layout

```
app/                    routes: / · /countries/[iso3] · /score · /method
components/
  nav/                  FloatingNav
  ui/                   skeletons, error state, chips, illustrative badge
  charts/               RingGauge, WorldMap, QuadrantChart, DivergingBars
  overview/ country/ score/ method/   page sections
lib/
  tokens.ts             design tokens (also feed tailwind.config.ts)
  api.ts config.ts types.ts           data layer
  mocks/                mock API (illustrative data only)
  segments.ts           quadrant logic, colours, regions and zoom boxes
  profile.ts products.ts              Score-page form options and product rules
public/data/world.json  pre-projected world map
```
