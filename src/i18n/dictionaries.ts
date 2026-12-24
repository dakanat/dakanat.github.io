import type { SkillCategory } from "@/data/cv";
import type { Locale } from "./locales";

export type Dictionary = {
  meta: {
    /** for search results and link previews; "{name}" and "{title}" come from the profile */
    description: string;
  };
  sections: {
    education: string;
    workExperience: string;
    publications: string;
    awards: string;
    invitedTalks: string;
    fundingSources: string;
    skills: string;
  };
  publications: {
    international: string;
    preprints: string;
    domestic: string;
    /** "{n}" is replaced with the citation count */
    citations: string;
  };
  labels: {
    advisor: string;
    and: string;
    in: string;
    researchInterests: string;
  };
  skills: Record<SkillCategory, string>;
  play: {
    hint: string;
    stars: string;
    /** shown briefly when the last star is found */
    unlocked: string;
    /** shown briefly when the chest is opened */
    thanks: string;
  };
  footer: {
    copyright: string;
    /** "{source}" becomes a link to Semantic Scholar, "{date}" the date the counts were fetched */
    citationSource: string;
  };
};

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./en").then((m) => m.default),
  ja: () => import("./ja").then((m) => m.default),
};

export function getDictionary(locale: Locale): Promise<Dictionary> {
  return dictionaries[locale]();
}
