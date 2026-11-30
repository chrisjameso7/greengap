import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CountryView } from "@/components/country/CountryView";

type Props = { params: Promise<{ iso3: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { iso3 } = await params;
  const code = iso3.toUpperCase();
  return pageMetadata({
    title: `${code} country profile`,
    description: `Access to finance and green readiness for ${code}: indicators, what drives access, who is left out, and where capital should go.`,
    path: `/countries/${code}`,
  });
}

export default async function CountryPage({ params }: Props) {
  const { iso3 } = await params;
  return <CountryView key={iso3} iso3={iso3.toUpperCase()} />;
}
