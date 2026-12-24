import type { Locale } from "@/i18n/locales";

export interface Profile {
  name: string;
  title: string;
  email: string;
  links: { label: string; url: string }[];
  researchInterests: string;
}

export interface EducationEntry {
  degree: string;
  period: string;
  department: string;
  school: string;
  advisors: { name: string; url: string }[];
}

export interface WorkEntry {
  role: string;
  period: string;
  organization: string;
  /** set on the role held now, which the timeline highlights */
  current?: boolean;
  responsibilities?: string[];
}

export interface Publication {
  myname: string;
  authors: string;
  title: string;
  venue: string;
  year: number;
  /** not peer-reviewed; listed under its own heading */
  preprint?: boolean;
  links: { label: string; url: string }[];
}

export interface AwardEntry {
  title: string;
  organization: string;
  year: string;
}

export interface InvitedTalk {
  title: string;
  venue: string;
  location: string;
  date: string;
}

export interface FundingEntry {
  title: string;
  period: string;
  monthlyAmount?: string;
}

/** Skill groups, in the order they are listed. */
export const skillCategories = ["language", "knowledge", "infra"] as const;
export type SkillCategory = (typeof skillCategories)[number];

export interface SkillEntry {
  label: string;
  category: SkillCategory;
}

export interface CvData {
  profile: Profile;
  education: EducationEntry[];
  workExperience: WorkEntry[];
  publications: Publication[];
  domesticConferences: string;
  awards: AwardEntry[];
  invitedTalks: InvitedTalk[];
  funding: FundingEntry[];
  skills: SkillEntry[];
}

/** Skill names by category, in display order, leaving out empty categories. */
export function groupSkills(skills: SkillEntry[]): { category: SkillCategory; items: string[] }[] {
  return skillCategories
    .map((category) => ({ category, items: skills.filter((s) => s.category === category).map((s) => s.label) }))
    .filter((g) => g.items.length > 0);
}

const modules: Record<Locale, () => Promise<{ default: CvData }>> = {
  en: () => import("./cv.en"),
  ja: () => import("./cv.ja"),
};

export async function getCvData(locale: Locale): Promise<CvData> {
  const mod = await modules[locale]();
  return mod.default;
}
