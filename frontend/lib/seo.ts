import type { Metadata } from "next";

const SOCIAL_ALT =
  "GreenGap: capital is missing where green potential is highest. Access to finance and green readiness, mapped for lenders, fintechs and policymakers.";

/**
 * Per-page metadata: title, description, canonical URL and matching social tags.
 * metadataBase in app/layout.tsx makes the URLs absolute.
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  /** Page title; the layout's template adds " · GreenGap". Omit for the home page. */
  title?: string;
  description: string;
  path: string;
}): Metadata {
  const social = title ? `${title} · GreenGap` : "GreenGap · Where green potential meets missing finance";
  // A page that sets its own openGraph/twitter objects doesn't inherit app/opengraph-image.png,
  // so name the shared social image here (the file convention still wins on the home page).
  const image = { url: "/opengraph-image.png", width: 1200, height: 630, alt: SOCIAL_ALT, type: "image/png" };
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "GreenGap", locale: "en_US", url: path, title: social, description, images: [image] },
    twitter: { card: "summary_large_image", title: social, description, images: [{ url: "/twitter-image.png", alt: SOCIAL_ALT }] },
  };
}
