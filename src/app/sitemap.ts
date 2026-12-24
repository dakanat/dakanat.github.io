import type { MetadataRoute } from "next";
import { locales } from "@/i18n/locales";
import { languageUrls } from "@/lib/metadata";
import { SITE_URL, localePath } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...locales.map(localePath)].map((path) => ({
    url: `${SITE_URL}${path}`,
    alternates: { languages: languageUrls },
  }));
}
