import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { MethodView } from "@/components/method/MethodView";

export const metadata: Metadata = pageMetadata({
  title: "Method",
  description:
    "How GreenGap is built: the access and green readiness indices, the four segments, the access model, data sources and limitations.",
  path: "/method",
});

export default function MethodPage() {
  return <MethodView />;
}
