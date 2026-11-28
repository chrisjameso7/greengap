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

In mock mode the UI shows **"Illustrative data"** badges and footnotes, and the Score page's nav chip reads "Illustrative model". In live mode these disappear and the chip reads "Model live".

### Switching to the real API

Set one variable and restart:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

The backend must allow CORS from the frontend's origin, since requests are made from the browser.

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

What the client tolerates:
- **Missing `quadrant`:** computed from the two scores, split at 50.
- **Shares sent as 0–100 instead of 0–1:** converted.
- **Missing `band`:** derived from `probability`.
- **Missing optional extensions:** the UI hides the panel or shows "—". These are `income_group`, `account_ownership`, `borrowed_formal`, `opportunity`, `model_name`, `test_n` and `summary`.

Units the backend should send are documented at the top of `lib/types.ts`. In short: scores are 0–100, and shares, probabilities and driver effects are on a 0–1 scale.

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
