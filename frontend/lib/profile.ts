/**
 * Options for the "Score a profile" form and their mapping to the POST /api/score body.
 * Shared by the form (components/score) and the mock scorer (lib/mocks/score.ts).
 */
import type { Education, Employment, Gender, ScoreRequest } from "./types";

export const AGE_GROUPS = [
  { label: "15–24", age: 20 },
  { label: "25–34", age: 30 },
  { label: "35–54", age: 45 },
  { label: "55+", age: 62 },
] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number]["label"];

export function ageGroupOf(age: number): AgeGroup {
  if (age < 25) return "15–24";
  if (age < 35) return "25–34";
  if (age < 55) return "35–54";
  return "55+";
}

export const GENDERS: { value: Gender; label: string }[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
];

export const EDUCATION: { value: Education; label: string }[] = [
  { value: "primary", label: "Primary or less" },
  { value: "secondary", label: "Secondary" },
  { value: "tertiary", label: "Tertiary" },
];

/** The form offers two income groups; they map to a representative quintile. */
export const INCOME_GROUPS = [
  { label: "Poorest 40%", quintile: 2 },
  { label: "Richest 60%", quintile: 4 },
] as const;
export type IncomeGroup = (typeof INCOME_GROUPS)[number]["label"];

export function incomeGroupOf(q: number): IncomeGroup {
  return q <= 2 ? "Poorest 40%" : "Richest 60%";
}

export const WORK: { value: Employment; label: string; short: string }[] = [
  { value: "self_employed", label: "Self-employed / trader", short: "Self-employed" },
  { value: "employed", label: "Employed", short: "Employed" },
  { value: "not_working", label: "Not working", short: "Not working" },
];

export interface ProfileForm {
  economy: string;
  age: AgeGroup;
  gender: Gender;
  education: Education;
  income: IncomeGroup;
  work: Employment;
  urban: boolean;
  phone: boolean;
  internet: boolean;
}

/** The design's example profile. */
export const EXAMPLE_PROFILE: ProfileForm = {
  economy: "NGA",
  age: "25–34",
  gender: "female",
  education: "secondary",
  income: "Poorest 40%",
  work: "self_employed",
  urban: false,
  phone: true,
  internet: false,
};

export function toScoreRequest(f: ProfileForm): ScoreRequest {
  const age = AGE_GROUPS.find((g) => g.label === f.age)?.age ?? 30;
  const q = INCOME_GROUPS.find((g) => g.label === f.income)?.quintile ?? 2;
  return {
    economy: f.economy,
    age,
    gender: f.gender,
    education: f.education,
    income_quintile: q as ScoreRequest["income_quintile"],
    employed: f.work,
    urban: f.urban,
    has_mobile: f.phone,
    has_internet: f.internet,
  };
}
