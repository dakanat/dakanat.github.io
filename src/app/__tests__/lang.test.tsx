import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font" });
  return { IBM_Plex_Mono: font, IBM_Plex_Sans_JP: font };
});

import HomeLayout from "@/app/(home)/layout";
import LocaleLayout from "@/app/[locale]/layout";
import { locales } from "@/i18n/locales";

describe("static <html lang>", () => {
  it.each(locales)("is the language of the page on /%s/", async (locale) => {
    const html = renderToStaticMarkup(await LocaleLayout({ children: "page", params: Promise.resolve({ locale }) }));
    expect(html).toMatch(new RegExp(`^<html lang="${locale}"`));
  });

  it("is en on /, whose fallback links are in English", () => {
    expect(renderToStaticMarkup(HomeLayout({ children: "page" }))).toMatch(/^<html lang="en"/);
  });
});
