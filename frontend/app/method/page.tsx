import type { Metadata } from "next";
import { MethodView } from "@/components/method/MethodView";

export const metadata: Metadata = { title: "Method" };

export default function MethodPage() {
  return <MethodView />;
}
