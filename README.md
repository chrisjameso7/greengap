# greengap
Team Ultron Green Gap

GreenGap scores economies on **access to formal finance** and **green readiness** (both 0–100) and maps the **Green Gap**: countries that are green-ready but shut out of finance. Entry to the 10Alytics Global Hackathon 2026 (Finance track, SDG 12).

## Repository layout

| Folder | What's in it |
| ------ | ------------ |
| [`frontend/`](frontend/README.md) | Next.js + TypeScript + Tailwind dashboard. Runs on mock data until the API URL is set. |
| [`design-handoff/`](design-handoff/MASTER_PROMPT.md) | Frontend brief, the three approved screens, and the world map geometry |

## Frontend quick start

```bash
cd frontend
npm install
npm run dev
```

It runs on illustrative mock data by default. Set `NEXT_PUBLIC_API_URL` to the FastAPI base URL to switch to live data; see [frontend/README.md](frontend/README.md).
