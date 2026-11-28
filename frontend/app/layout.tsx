import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { FloatingNav } from "@/components/nav/FloatingNav";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-space-grotesk", display: "swap" });

export const metadata: Metadata = {
  title: { default: "GreenGap", template: "%s · GreenGap" },
  description:
    "GreenGap scores economies on access to formal finance and on green readiness, and shows lenders where the two don't meet.",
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
