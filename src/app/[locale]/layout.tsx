import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RootDocument from "@/components/RootDocument";
import { isLocale, locales } from "@/i18n/locales";

/** Only the locales below exist; anything else is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Daiki Tanaka",
  description: "CV of Daiki Tanaka",
};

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
