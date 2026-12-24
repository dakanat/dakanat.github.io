// Imported by scripts/build-pdf.mjs as well, which Node runs directly by stripping the types:
// keep this file free of imports and of syntax that needs compiling (enums etc.).

export const locales = ["ja", "en"] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Japanese for visitors whose browser prefers Japanese, English for everyone else. */
export function pickLocale(languages: readonly string[]): Locale {
  return languages[0]?.toLowerCase().startsWith("ja") ? "ja" : "en";
}
