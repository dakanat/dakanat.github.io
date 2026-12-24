import { groupSkills, type SkillEntry } from "@/data/cv";
import Section, { Row } from "./Section";
import type { Dictionary } from "@/i18n/dictionaries";

export default function Skills({ t, skills }: { t: Dictionary; skills: SkillEntry[] }) {
  const groups = groupSkills(skills);
  if (groups.length === 0) return null;
  return (
    <Section title={t.sections.skills}>
      {groups.map((g) => (
        <Row key={g.category} when={<span className="font-sans text-[14px]">{t.skills[g.category]}</span>}>
          <p>{g.items.join(" · ")}</p>
        </Row>
      ))}
    </Section>
  );
}
