import { describe, it, expect } from "vitest";
import { getCvData } from "@/data/cv";
import type { CvData } from "@/data/cv";
import { locales } from "@/i18n/locales";

describe("getCvData", () => {
  it('returns English data for "en"', async () => {
    const data = await getCvData("en");
    expect(data.profile.name).toBeTruthy();
    expect(typeof data.profile.email).toBe("string");
  });

  it('returns Japanese data for "ja"', async () => {
    const data = await getCvData("ja");
    expect(data.profile.name).toBeTruthy();
  });

  it("returns all CvData fields", async () => {
    const data = await getCvData("en");
    const keys: (keyof CvData)[] = [
      "profile",
      "education",
      "workExperience",
      "publications",
      "domesticConferences",
      "awards",
      "invitedTalks",
      "funding",
      "skills",
    ];
    for (const key of keys) {
      expect(data).toHaveProperty(key);
    }
  });

  it("marks as current exactly the roles whose period is open-ended", async () => {
    for (const locale of locales) {
      const { workExperience } = await getCvData(locale);
      for (const w of workExperience) expect(!!w.current, w.period).toBe(/現在|Present/.test(w.period));
    }
  });

  it("skills categories are language, knowledge or infra", async () => {
    const data = await getCvData("en");
    for (const skill of data.skills) {
      expect(["language", "knowledge", "infra"]).toContain(skill.category);
    }
  });

  it("lists the current Sapeet role first in both locales", async () => {
    for (const locale of locales) {
      const data = await getCvData(locale);
      expect(data.workExperience[0].organization).toMatch(/Sapeet/);
      expect(data.workExperience[0].role).toMatch(/AI Engineer/);
    }
  });
});
