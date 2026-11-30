import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GreenGap",
    short_name: "GreenGap",
    description:
      "Access to formal finance and green readiness, mapped: see where green-ready economies are shut out of finance.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#050C0A",
    theme_color: "#050C0A",
    categories: ["finance", "business", "education"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
