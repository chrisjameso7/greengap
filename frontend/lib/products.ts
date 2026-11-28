/**
 * Product matching for the "Score a profile" page — UI copy rules from Score.dc.html,
 * keyed on the profile's barriers. No statistics here.
 */
import type { ProfileForm } from "./profile";

export interface ProductMatch {
  name: string;
  tag: string;
  why: string;
}

export function matchProducts(f: ProfileForm): ProductMatch[] {
  const out: ProductMatch[] = [];
  if (f.phone && !f.internet)
    out.push({ name: "USSD mobile money", tag: "Offline", why: "Has a phone but no data — USSD wallets work without internet." });
  if (!f.urban)
    out.push({ name: "Pay-as-you-go solar", tag: "Builds credit", why: "Daily repayments create a credit record without collateral." });
  if (f.work === "self_employed")
    out.push({ name: "Cash-flow MSME loan", tag: "Green-linked", why: "Priced on sales history; cheaper for energy-saving upgrades." });
  if (!f.phone)
    out.push({ name: "Agent-assisted account", tag: "Low barrier", why: "Opened at a local agent with basic ID, no phone needed." });
  if (out.length < 2) out.push({ name: "Green savings goal", tag: "Low barrier", why: "Automated savings toward efficient equipment." });
  return out.slice(0, 3);
}
