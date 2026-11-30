import type { Config } from "tailwindcss";
import { colors, radii } from "./lib/tokens";

/**
 * Token names (see lib/tokens.ts):
 *   bg-page · bg-surface · bg-surface-2 · bg-inset · border-border · border-border-strong
 *   text-fg · text-fg-muted · text-fg-soft
 *   mint · amber · green · blue · grey · unscored
 *   chip pairs: bg-chip-gap-bg / text-chip-gap-fg (gap, leaders, access, lagging)
 *   radii: rounded-card (32) · rounded-tile (24) · rounded-row (16) · rounded-row-lg (18) · rounded-pill
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors,
      borderRadius: radii,
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "Space Grotesk", "sans-serif"],
      },
      boxShadow: {
        nav: "0 18px 50px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.09), inset 0 -1px 0 rgba(0,0,0,0.4)",
        "nav-active": "inset 0 1px 0 rgba(255,255,255,0.8)",
        cta: "inset 0 1px 0 rgba(255,255,255,0.6), 0 6px 18px rgba(92,242,166,0.25)",
        "cta-flat": "inset 0 1px 0 rgba(255,255,255,0.6)",
        float: "0 14px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)",
        "inset-hi": "inset 0 1px 0 rgba(255,255,255,0.04)",
      },
      maxWidth: { page: "1320px" },
      keyframes: {
        shimmer: { "0%, 100%": { opacity: "0.55" }, "50%": { opacity: "1" } },
      },
      animation: { shimmer: "shimmer 1.4s ease-in-out infinite" },
    },
  },
  plugins: [],
};

export default config;
