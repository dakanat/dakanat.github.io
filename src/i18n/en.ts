import type { Dictionary } from "./dictionaries";

const en: Dictionary = {
  meta: {
    description: "CV of {name}, {title}: work experience, publications, education, awards and skills.",
  },
  sections: {
    education: "Education",
    workExperience: "Work Experience",
    publications: "Publications",
    awards: "Awards",
    invitedTalks: "Invited Talks",
    fundingSources: "Funding Sources",
    skills: "Skills",
  },
  publications: {
    international: "International Conferences",
    preprints: "Preprints",
    domestic: "Domestic Conferences",
    citations: "{n} citations",
  },
  labels: {
    advisor: "Advisor",
    and: "and",
    in: "in",
    researchInterests: "Research",
  },
  skills: {
    language: "Languages & Frameworks",
    knowledge: "Knowledge",
    infra: "Cloud & Infrastructure",
  },
  play: {
    hint: "Click to guide the stick figure.",
    stars: "Stars collected",
    unlocked: "Chest unlocked ↓",
    thanks: "Thank you for your time.",
  },
  footer: {
    copyright: "© 2026 Daiki Tanaka. All Rights Reserved.",
    citationSource: "Citation counts from {source} (as of {date}).",
  },
};

export default en;
