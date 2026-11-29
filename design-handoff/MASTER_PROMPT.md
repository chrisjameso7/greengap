You are building the frontend for **GreenGap**, Team Ultron's entry to the 10Alytics Global Hackathon 2026 (Finance track, SDG 12). Deadline is Mon 30 Nov, 9 PM Lagos time, so favour working and polished over clever.

## What GreenGap is
A dashboard that scores 140+ countries on two things: **Access** to formal finance (0–100) and **Green Readiness**, meaning how sustainable and resource-efficient its businesses are (0–100). Plotting one against the other shows the **Green Gap**: countries that are green-ready but shut out of finance. A "Score a profile" tool also predicts one person's likelihood of having formal finance and explains why.

Users are lenders, fintechs, development finance groups and policymakers.

## Your job right now
Build the **UI only**, against **mock data**. The backend (FastAPI) and the ML model come later. Build it so that switching to the real API is a one-line change.

## Design source of truth
`design-handoff/screens/` holds three approved screens: `Main.dc.html` (Overview), `Country.dc.html` (Country profile) and `Score.dc.html` (Score a profile). They're HTML with inline styles from a design tool, plus a small `class Component` script at the bottom holding the sample data and interaction logic.
- **Read all three before writing code.**
- Recreate them faithfully in React: layout, spacing, radii, colours, type, copy, interactions.
- Don't copy their runtime-specific syntax (`<x-dc>`, `<sc-for>`, `<sc-if>`, `{{holes}}`, `DCLogic`). Translate them into idiomatic React and Tailwind.
- The sample data inside the scripts is your starting mock data.

`design-handoff/world.json` is the world map: `{ w: 960, h: 470, c: [{ i: ISO3, n: name, d: SVG path }] }`, already projected (Natural Earth). Render it as an inline `<svg viewBox="0 0 960 470">` with one `<path>` per country. Don't add a map library.

## Stack
- Next.js 14+ (App Router), TypeScript (strict), Tailwind CSS
- Fonts via `next/font/google`: **Space Grotesk** (headings and all numbers, with `tabular-nums`) and **Inter** (body)
- No component library and no chart library unless something truly needs one. The charts are simple shapes: build them with divs and SVG, like the design does.
- `pnpm` or `npm`, whichever is already set up.

## Design tokens (put them in tailwind.config)
- page `#050C0A`, surface `#0C1915`, surface-2 `#101F1A`, inset `#08120F`, border `#1C2E28`, border-strong `#2A423A`
- text `#EEF6F2`, text-muted `#93A69E`, text-soft `#B9C9C2`
- mint `#5CF2A6` (primary), amber `#FFB547` (Green Gap), green `#1FA971` (Leaders), blue `#8FB8FF` (Access-led), grey `#55655F` (Lagging), unscored `#17261F`
- chip pairs (bg / fg): gap `#3A2A0E`/`#FFC871`, leaders `#123526`/`#5CF2A6`, access-led `#16263C`/`#A9C7FF`, lagging `#1E2925`/`#B9C9C2`
- radii: big cards `32px`, tiles `24px`, rows `16–18px`, pills `999px`

## Signature details (don't lose these)
1. **Floating pill navbar:** detached from the top edge, centred, `sticky top-4`, fully rounded. Solid `#0F1E19` background with a border, a deep drop shadow, and an inset top highlight (`inset 0 1px 0 rgba(255,255,255,.09)`) for the liquid-glass shape. **No blur or glass background.** The active page is a white pill with dark text. There's a mint CTA on the right. It should wrap cleanly on small screens.
2. Decorative circles and rings in card corners (absolute-positioned, `overflow-hidden` on the card).
3. **Map:** fill each country by its segment, and use `#2A3833` for scored countries outside the selected region. On hover, update a floating info card. The region buttons zoom with a CSS `transform: translate(...) scale(...)` on the `<g>` and a 0.7s ease. Scale `stroke-width` as `0.6/scale` so borders stay thin. Zoom boxes `[x,y,w,h]` in map units:
   - All: `[0,0,960,470]`
   - Sub-Saharan Africa: `[425,180,200,205]`
   - South Asia: `[610,135,150,130]`
   - Latin America: `[170,160,226,292]`
   - MENA: `[425,135,230,110]`
4. **Quadrant chart:** four rounded blocks, each with its outer corner more rounded (22px). Bubbles are positioned by percentage, sized by unbanked adults, and glow in their segment colour.
5. **Ring gauges:** `conic-gradient`, with an inner circle masking the centre.
6. **Diverging bar charts** for the SHAP drivers, with a dashed zero line in the middle. Positive bars are blue and round on the right; negative bars are amber and round on the left.

## Pages (routes)
- `/`: Overview (Main.dc.html)
- `/countries/[iso3]`: Country profile (Country.dc.html). `/countries` redirects to `/countries/NGA`.
- `/score`: Score a profile (Score.dc.html)
- `/method`: a simple Methodology page in the same style: data sources, how both scores are built, model metrics, limitations. Write it from the facts on this page; don't invent numbers.

## Data layer (most important for the later integration)
Create `lib/types.ts` and `lib/api.ts` matching this API contract exactly:

```
GET  /api/countries          -> Country[]   { iso3, name, region, access_score, green_score, quadrant, unbanked_adults }
GET  /api/countries/{iso3}   -> CountryDetail  (Country + indicators: {name,value,pct,source}[] for access and green,
                                 predicted_access, actual_access, drivers: {feature, effect}[],
                                 exclusion: {gender|location|income: [{label, value}]}, peers: Country[])
POST /api/score              -> body { economy, age, gender, education, income_quintile, employed, urban, has_mobile, has_internet }
                                returns { probability, band: 'low'|'medium'|'high', top_factors: [{feature, effect}] }
GET  /api/meta               -> { features, model_metrics: {auc, f1}, index_weights }
```

- `quadrant` is one of: `green_gap | leaders | access_led | lagging`. Work it out on the frontend as a fallback (split at 50) if the API leaves it out.
- `lib/api.ts` reads `NEXT_PUBLIC_API_URL`. If it's unset or `NEXT_PUBLIC_USE_MOCKS=true`, it returns data from `lib/mocks/*.ts`, built from the sample data in the design files.
- The mock `/score` uses the additive logic in `Score.dc.html`, so the page works live.
- Every page fetches through `lib/api.ts`, never straight from mocks.
- Add loading skeletons and an error state for each fetch.
- Keep the visible **"Illustrative data"** badge while mocks are on, and hide it when real data is connected.

## Components (suggested)
`FloatingNav`, `HeroCard`, `StatTile`, `RingGauge`, `WorldMap`, `MapInfoCard`, `RegionPills`, `QuadrantChart`, `GapRankList`, `SegmentMix`, `CountryTable`, `IndicatorPanel`, `DivergingBars`, `ExclusionBars`, `OpportunityPanel`, `PeerTable`, `ScoreForm` (pill selects and real checkbox toggle switches), `ScoreResult`, `ProductCards`.

## Quality bar
- Responsive: looks right at 1440 and 1280, and nothing breaks at 390px. Cards stack and wide tables scroll inside their own box.
- Accessible: real `<button>`, `<a>` and `<label>`; `aria-pressed` on toggle pills; `aria-label` on icon-only buttons; visible focus rings; text contrast at least 4.5:1.
- No lorem ipsum and no invented statistics outside `lib/mocks`.
- `npm run build` and `npm run lint` pass with zero errors.
- Write a README section covering: run, env vars, mock vs live mode, and where to change the API URL.

## Working style
1. Read the three design files and `world.json`. Reply with a short build plan and the file tree, then start. Don't wait for approval unless something is truly ambiguous.
2. Build in this order: tokens, layout and nav → Overview → Score → Country → Method → polish.
3. After each page, run the dev server, compare against the design file, and fix differences before moving on.
4. Commit after each page with a clear message.
