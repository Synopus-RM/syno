// Pure plugin & file token-consumption estimator (PRD S-25). Zero network/process calls.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const estTokens = (chars) => Math.ceil(chars / 4);
const descOf = (md) => /^---\n([\s\S]*?)\n---\n/.exec(md)?.[1]?.match(/^description:\s*(.*)$/m)?.[1] ?? "";

export function auditPluginTokens(pluginRoot) {
  const skillsDir = join(pluginRoot, "skills");
  const skills = readdirSync(skillsDir)
    .filter((d) => existsSync(join(skillsDir, d, "SKILL.md")))
    .sort()
    .map((name) => {
      const skillMd = readFileSync(join(skillsDir, name, "SKILL.md"), "utf8");
      const descChars = descOf(skillMd).length;
      const playbookPath = join(skillsDir, name, "PLAYBOOK.md");
      const playbookChars = existsSync(playbookPath) ? readFileSync(playbookPath, "utf8").length : 0;
      return {
        name,
        descChars,
        descTokens: estTokens(descChars),
        skillChars: skillMd.length,
        skillTokens: estTokens(skillMd.length),
        playbookChars,
        playbookTokens: estTokens(playbookChars),
      };
    });

  const roleCardPath = join(skillsDir, "console/references/role-card.md");
  const roleCardChars = existsSync(roleCardPath) ? readFileSync(roleCardPath, "utf8").length : 0;
  const totalDescChars = skills.reduce((s, x) => s + x.descChars, 0);
  const totalSkillChars = skills.reduce((s, x) => s + x.skillChars, 0);
  const totalPlaybookChars = skills.reduce((s, x) => s + x.playbookChars, 0);

  return {
    skillCount: skills.length,
    totals: {
      descChars: totalDescChars,
      descTokens: estTokens(totalDescChars),
      skillChars: totalSkillChars,
      skillTokens: estTokens(totalSkillChars),
      playbookChars: totalPlaybookChars,
      playbookTokens: estTokens(totalPlaybookChars),
      roleCardChars,
      roleCardTokens: estTokens(roleCardChars),
    },
    skills,
  };
}

export function estimateText(text, label = "input") {
  const str = String(text ?? "");
  return { label, chars: str.length, lines: str ? str.split(/\r?\n/).length : 0, tokens: estTokens(str.length) };
}
