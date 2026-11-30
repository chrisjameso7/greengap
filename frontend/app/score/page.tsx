import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ScoreView } from "@/components/score/ScoreView";

export const metadata: Metadata = pageMetadata({
  title: "Score a profile",
  description:
    "Predict one person’s likelihood of having formal finance with a model trained on Global Findex 2025 data, see why, and get matched products.",
  path: "/score",
});

export default function ScorePage() {
  return <ScoreView />;
}
