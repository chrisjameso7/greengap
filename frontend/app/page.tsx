import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { OverviewView } from "@/components/overview/OverviewView";

export const metadata: Metadata = pageMetadata({
  description:
    "See where green-ready economies are shut out of formal finance: a world map, gap ranking and quadrant chart of access to finance vs green readiness.",
  path: "/",
});

export default function OverviewPage() {
  return <OverviewView />;
}
