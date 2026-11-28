/**
 * GreenGap design tokens — the single source of truth.
 * tailwind.config.ts imports these, and components use them for the few
 * values that must be computed at runtime (map fills, bubble glows, gauges).
 */

export const colors = {
  page: "#050C0A",
  surface: { DEFAULT: "#0C1915", 2: "#101F1A", raised: "#0F1E19", hover: "#13261F" },
  inset: "#08120F",
  border: { DEFAULT: "#1C2E28", strong: "#2A423A", nav: "#22372F", hair: "#16261F", dash: "#2E463E" },
  fg: {
    DEFAULT: "#EEF6F2",
    muted: "#93A69E",
    soft: "#B9C9C2",
    lead: "#A9BBB3",
    bright: "#D3E0DA",
    faint: "#7E918A",
  },
  track: { DEFAULT: "#1C2E28", 2: "#1A2C25", 3: "#1E3029" },
  button: { DEFAULT: "#142721" },
  mint: { DEFAULT: "#5CF2A6", hover: "#A8FFD2", soft: "#7DF7BA", ink: "#04140D", wash: "#17302A" },
  amber: { DEFAULT: "#FFB547", soft: "#FFC56F", light: "#FFC871", ink: "#1A1003", wash: "#2A2111", deep: "#241B0C", text: "#FFD9A0" },
  green: "#1FA971",
  blue: "#8FB8FF",
  grey: "#55655F",
  unscored: "#17261F",
  outside: "#2A3833",
  chip: {
    gap: { bg: "#3A2A0E", fg: "#FFC871" },
    leaders: { bg: "#123526", fg: "#5CF2A6" },
    access: { bg: "#16263C", fg: "#A9C7FF" },
    lagging: { bg: "#1E2925", fg: "#B9C9C2" },
  },
  quad: { gap: "#241B0C", leaders: "#0E2A1E", lagging: "#121D1A", access: "#111E2B" },
  decor: { ring: "#10261E", disc: "#13301F" },
} as const;

export const radii = {
  card: "32px",
  tile: "24px",
  row: "16px",
  "row-lg": "18px",
  pill: "999px",
} as const;
