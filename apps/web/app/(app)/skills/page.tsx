import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactElement } from 'react'

import { SkillCard } from '@/components/skills/skill-card'
import { SKILLS } from '@/lib/skills/skills'

export const metadata: Metadata = { title: 'Skills' }

/** The skills Claude can run for the band, and how to start each one. */
export default function SkillsPage(): ReactElement {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 md:px-8 md:py-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Skills
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Step-by-step jobs Claude can do for your band, using the app’s data.
          First <Link href="/settings/mcp">connect Claude</Link> to the app
          (Settings → MCP); then ask for a skill by name or pick its prompt.
          Claude shows you its work and asks before it sends or posts anything.
        </p>
      </header>
      {SKILLS.map((skill) => (
        <SkillCard key={skill.name} skill={skill} />
      ))}
    </main>
  )
}
