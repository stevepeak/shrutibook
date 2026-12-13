import { SKILL_FILES } from './skills.generated'

/** A skill from `skills/<name>/SKILL.md`, as the app MCP serves it. */
export type Skill = {
  /** The frontmatter `name`, e.g. `flyer-director`. */
  name: string
  /** The body's `# Heading`, e.g. `Flyer Director`. */
  title: string
  /** Its MCP prompt (a slash command in Claude Code), e.g. `flyer_director`. */
  promptName: string
  /** When to use it, from the frontmatter. */
  description: string
  /** The instructions: everything after the frontmatter. */
  body: string
}

/** Splits a SKILL.md into its frontmatter fields and body. */
export function parseSkill(markdown: string): Skill {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(markdown)
  if (!match?.[1] || match[2] === undefined) {
    throw new Error('SKILL.md must start with --- frontmatter ---')
  }
  const field = (key: string): string => {
    const line = new RegExp(`^${key}:\\s*(.+)$`, 'm').exec(match[1] ?? '')
    if (!line?.[1]) throw new Error(`SKILL.md frontmatter needs "${key}"`)
    return line[1].trim()
  }
  const name = field('name')
  const body = match[2].trim()
  const heading = /^# (.+)$/m.exec(body)?.[1]?.trim()
  if (!heading) throw new Error('SKILL.md body needs a "# Title" heading')
  return {
    name,
    title: heading,
    promptName: name.replaceAll('-', '_'),
    description: field('description'),
    body,
  }
}

/** Every skill in the repo's `skills/` folder. */
export const SKILLS: readonly Skill[] =
  Object.values(SKILL_FILES).map(parseSkill)
