/**
 * ILLUSTRATIVE MOCK SCORER — the additive logic from design-handoff/screens/Score.dc.html,
 * applied to the POST /api/score request body. Not the trained model.
 */
import { ageGroupOf, incomeGroupOf } from "../profile";
import type { Band, Driver, ScoreRequest, ScoreResponse } from "../types";

const EDU = { primary: ["Primary or less", -8], secondary: ["Secondary", 4], tertiary: ["Tertiary", 12] } as const;
const WORK = { self_employed: ["Self-employed", 2], employed: ["Employed", 7], not_working: ["Not working", -6] } as const;
const AGE = { "15–24": -6, "25–34": 2, "35–54": 4, "55+": -2 } as const;

/** @param baseShare the economy's average account ownership (0–1). */
export function mockScore(req: ScoreRequest, baseShare: number): ScoreResponse {
  const base = Math.round(baseShare * 100);
  const inc = incomeGroupOf(req.income_quintile);
  const ageGroup = ageGroupOf(req.age);
  const effects: [string, number][] = [
    ["Mobile phone", req.has_mobile ? 8 : -12],
    ["Internet use", req.has_internet ? 9 : -6],
    [EDU[req.education][0], EDU[req.education][1]],
    [inc, inc === "Poorest 40%" ? -7 : 5],
    [req.urban ? "Urban" : "Rural", req.urban ? 5 : -5],
    [WORK[req.employed][0], WORK[req.employed][1]],
    [req.gender === "female" ? "Female" : "Male", req.gender === "female" ? -3 : 3],
    [`Age ${ageGroup}`, AGE[ageGroup]],
  ];
  const pts = Math.max(3, Math.min(97, base + effects.reduce((s, [, v]) => s + v, 0)));
  const band: Band = pts < 35 ? "low" : pts <= 65 ? "medium" : "high";
  const top_factors: Driver[] = effects
    .map(([feature, v]) => ({ feature, effect: v / 100 }))
    .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  return { probability: pts / 100, band, top_factors };
}
