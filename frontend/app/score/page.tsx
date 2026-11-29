import type { Metadata } from "next";
import { ScoreView } from "@/components/score/ScoreView";

export const metadata: Metadata = { title: "Score a profile" };

export default function ScorePage() {
  return <ScoreView />;
}
