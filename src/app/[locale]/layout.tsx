import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RootDocument from "@/components/RootDocument";
import { getCvData } from "@/data/cv";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, locales } from "@/i18n/locales";
import { pageMetadata } from "@/lib/metadata";

/** Only the locales below exist; anything else is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [t, { profile }] = await Promise.all([getDictionary(locale), getCvData(locale)]);
  return pageMetadata({
    title: `${profile.name} | ${profile.title}`,
    description: t.meta.description.replace("{name}", profile.name).replace("{title}", profile.title),
    locale,
  });
}

/**
 * Being a root layout under a dynamic segment, this is shared by /ja/ and /en/: switching
 * language stays a client-side navigation (see loadProgress in Playground.tsx) and updates lang.
 */
export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <RootDocument lang={locale}>{children}</RootDocument>;
}
