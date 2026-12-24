import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/locales";
import { SITE_URL, localePath } from "@/lib/site";

/** hreflang alternates, the same on every page: / picks a language, so it is the x-default. */
const languages = {
  ...(Object.fromEntries(locales.map((l) => [l, localePath(l)])) as Record<Locale, string>),
  "x-default": "/",
};

/** The same alternates as absolute URLs, for sitemap.xml. */
export const languageUrls = Object.fromEntries(Object.entries(languages).map(([lang, path]) => [lang, `${SITE_URL}${path}`]));

const OG_LOCALES: Record<Locale, string> = { ja: "ja_JP", en: "en_US" };

/** Metadata of one page. Leave out `locale` for the language chooser at /. */
export function pageMetadata({ title, description, locale }: { title: string; description: string; locale?: Locale }): Metadata {
  const path = locale ? localePath(locale) : "/";
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: path, languages },
    openGraph: {
      type: "website",
      siteName: "Daiki Tanaka",
      title,
      description,
      url: path,
      ...(locale && {
        locale: OG_LOCALES[locale],
        alternateLocale: locales.filter((l) => l !== locale).map((l) => OG_LOCALES[l]),
      }),
    },
    twitter: { card: "summary" },
  };
}
