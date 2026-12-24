import { groupSkills, type CvData, type SkillCategory } from "@/data/cv";
import { scholarPaper, statsDate, totalCitations } from "@/data/scholar";
import { SITE_URL, localePath } from "@/lib/site";

const SKILL_LABELS: Record<SkillCategory, string> = {
  language: "Languages & frameworks",
  knowledge: "Knowledge",
  infra: "Cloud & infrastructure",
};

/** Plain-text summary of the CV for AI agents, following the llms.txt convention. */
export function toLlmsTxt(cv: CvData): string {
  const p = cv.profile;
  const lines: string[] = [
    `# ${p.name}`,
    "",
    `> ${p.title}. Research interests: ${p.researchInterests}`,
    "",
    "## Pages",
    `- [CV (English)](${SITE_URL}${localePath("en")})`,
    `- [CV (日本語)](${SITE_URL}${localePath("ja")})`,
    `- [CV as JSON](${SITE_URL}/cv.json): structured data for both languages`,
    "",
    "## Contact",
    `- Email: ${p.email}`,
    ...p.links.map((l) => `- [${l.label}](${l.url})`),
    "",
    "## Work Experience",
    ...cv.workExperience.flatMap((w) => [
      `- ${w.role}, ${w.organization} (${w.period})`,
      ...(w.responsibilities ?? []).map((r) => `  - ${r}`),
    ]),
    "",
    "## Publications",
    ...cv.publications.map((pub) => {
      const n = scholarPaper(pub.title)?.citations;
      return `- ${pub.authors}. "${pub.title}". ${pub.venue}, ${pub.year}. ${pub.links.map((l) => l.url).join(" ")}${n !== undefined ? ` (${n} citations)` : ""}`;
    }),
    `- Domestic conferences: ${cv.domesticConferences}`,
    ...(totalCitations() !== undefined ? [`- Total citations: ${totalCitations()} (Semantic Scholar, as of ${statsDate()})`] : []),
    "",
    "## Education",
    ...cv.education.map((e) => `- ${e.degree}, ${e.department}, ${e.school} (${e.period}). Advisor: ${e.advisors.map((a) => a.name).join(", ")}`),
    "",
    "## Awards",
    ...cv.awards.map((a) => `- ${a.title}, ${a.organization} (${a.year})`),
    "",
    "## Invited Talks",
    ...cv.invitedTalks.map((t) => `- "${t.title}", ${t.venue}, ${t.location} (${t.date})`),
    "",
    "## Funding",
    ...cv.funding.map((f) => `- ${f.title} (${f.period})${f.monthlyAmount ? `, ${f.monthlyAmount}` : ""}`),
    "",
    "## Skills",
    ...groupSkills(cv.skills).map((g) => `- ${SKILL_LABELS[g.category]}: ${g.items.join(", ")}`),
    "",
  ];
  return lines.join("\n");
}
