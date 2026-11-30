import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { FloatingNav } from "@/components/nav/FloatingNav";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-space-grotesk", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://greengap.vercel.app";
const SITE_TITLE = "GreenGap · Where green potential meets missing finance";
const SITE_DESCRIPTION =
  "GreenGap scores economies on access to formal finance and on green readiness, and shows lenders, fintechs and policymakers where the two don’t meet.";

// Icons, the social image and the manifest come from file conventions in app/:
// favicon.ico, icon.svg, apple-icon.png, opengraph-image.png, twitter-image.png, manifest.ts.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s · GreenGap" },
  description: SITE_DESCRIPTION,
  applicationName: "GreenGap",
  authors: [{ name: "Team Ultron" }],
  creator: "Team Ultron",
  keywords: ["GreenGap", "financial inclusion", "green finance", "SDG 12", "Global Findex", "access to finance", "green readiness"],
  category: "finance",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "GreenGap",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
  appleWebApp: { title: "GreenGap", capable: true, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#050C0A",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="min-h-screen bg-page font-sans text-[14px] text-fg">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-pill focus:bg-mint focus:px-4 focus:py-2 focus:font-semibold focus:text-page"
        >
          Skip to content
        </a>
        <div className="min-h-screen px-4 pb-14 pt-4">
          <FloatingNav />
          <main id="main" className="mx-auto flex max-w-page flex-col gap-[18px] pt-10">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
