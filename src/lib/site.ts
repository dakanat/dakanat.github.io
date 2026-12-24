import type { Locale } from "@/i18n/locales";

export const SITE_URL = "https://dakanat.github.io";

/** Path of the CV page in one language. */
export const localePath = (locale: Locale) => `/${locale}/` as const;
