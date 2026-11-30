import type { Metadata } from "next";
import { CountryView } from "@/components/country/CountryView";

type Props = { params: Promise<{ iso3: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { iso3 } = await params;
  return { title: `Country profile · ${iso3.toUpperCase()}` };
}

export default async function CountryPage({ params }: Props) {
  const { iso3 } = await params;
  return <CountryView key={iso3} iso3={iso3.toUpperCase()} />;
}
