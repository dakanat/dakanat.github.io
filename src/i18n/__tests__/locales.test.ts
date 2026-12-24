import { describe, it, expect } from "vitest";
import { isLocale, locales, pickLocale } from "@/i18n/locales";

describe("isLocale", () => {
  it("accepts exactly the locales of the site", () => {
    expect(locales).toEqual(["ja", "en"]);
    expect(locales.every(isLocale)).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale("")).toBe(false);
  });
});

describe("pickLocale", () => {
  it("picks Japanese when the browser prefers it", () => {
    expect(pickLocale(["ja-JP", "en-US"])).toBe("ja");
    expect(pickLocale(["ja"])).toBe("ja");
  });

  it("picks English otherwise, including when Japanese is only a fallback", () => {
    expect(pickLocale(["en-US", "ja"])).toBe("en");
    expect(pickLocale(["fr-FR"])).toBe("en");
    expect(pickLocale([])).toBe("en");
  });
});
