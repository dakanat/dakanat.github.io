import { describe, it, expect } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { pageMetadata } from "@/lib/metadata";

const text = { title: "T", description: "D" };
const languages = { ja: "/ja/", en: "/en/", "x-default": "/" };

describe("pageMetadata", () => {
  it("points a language page at itself and at the other language", () => {
    const m = pageMetadata({ ...text, locale: "ja" });
    expect(m.alternates).toEqual({ canonical: "/ja/", languages });
    expect(m.openGraph).toMatchObject({ ...text, url: "/ja/", locale: "ja_JP", alternateLocale: ["en_US"] });
  });

  it("makes / the x-default, with no language of its own", () => {
    const m = pageMetadata(text);
    expect(m.alternates).toEqual({ canonical: "/", languages });
    expect(m.openGraph).not.toHaveProperty("locale");
  });
});

describe("sitemap and robots", () => {
  it("lists every page with its alternates as absolute URLs", () => {
    const entries = sitemap();
    expect(entries.map((e) => e.url)).toEqual([
      "https://dakanat.github.io/",
      "https://dakanat.github.io/ja/",
      "https://dakanat.github.io/en/",
    ]);
    for (const e of entries) {
      expect(e.alternates?.languages).toEqual({
        ja: "https://dakanat.github.io/ja/",
        en: "https://dakanat.github.io/en/",
        "x-default": "https://dakanat.github.io/",
      });
    }
  });

  it("allows crawling and names the sitemap", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: "https://dakanat.github.io/sitemap.xml" });
  });
});
