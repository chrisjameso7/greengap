/**
 * ILLUSTRATIVE MOCK SCORER — the additive logic from design-handoff/screens/Score.dc.html,
 * applied to the POST /api/score request body. Not the trained model. The API only says
 * whether someone is employed, so self-employed and employed share one effect here.
 */
import { ageGroupOf } from "../profile";
import type { Band, Driver, ScoreRequest, ScoreResponse } from "../types";

const EDU = { primary_or_less: -8, secondary: 4, tertiary: 12 } as const;
const AGE = { "15–24": -6, "25–34": 2, "35–54": 4, "55+": -2 } as const;

/** @param baseShare the economy's average account ownership (0–1). */
export function mockScore(req: ScoreRequest, baseShare: number): ScoreResponse {
  const base = Math.round(baseShare * 100);
  // Feature codes match the backend's top_factors (keys of the request).
  const effects: [keyof ScoreRequest, number][] = [
    ["has_mobile", req.has_mobile ? 8 : -12],
    ["has_internet", req.has_internet ? 9 : -6],
    ["education", EDU[req.education]],
    ["income_quintile", req.income_quintile <= 2 ? -7 : 5],
    ["urban", req.urban ? 5 : -5],
    ["employed", req.employed ? 5 : -6],
    ["gender", req.gender === "female" ? -3 : 3],
    ["age", AGE[ageGroupOf(req.age)]],
  ];
  const pts = Math.max(3, Math.min(97, base + effects.reduce((s, [, v]) => s + v, 0)));
  // Same bands as the backend: low < 35 ≤ medium < 70 ≤ high.
  const band: Band = pts < 35 ? "low" : pts < 70 ? "medium" : "high";
  // Like the backend: the four largest absolute effects, most negative first.
  const top_factors: Driver[] = effects
    .map(([feature, v]) => ({ feature, effect: v / 100 }))
    .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect))
    .slice(0, 4)
    .sort((a, b) => a.effect - b.effect);
  return { probability: pts / 100, band, top_factors };
}
