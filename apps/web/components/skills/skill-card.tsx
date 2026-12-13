import { ChevronDown, Sparkles } from 'lucide-react'
import type { ReactElement } from 'react'

import { CopyButton } from '@/components/settings/copy-button'
import type { Skill } from '@/lib/skills/skills'

export type SkillCardProps = { skill: Skill }

/** One skill: what it does, the ways to run it, and its full instructions. */
export function SkillCard({ skill }: SkillCardProps): ReactElement {
  const request = `Use the ShrutiBook ${skill.title} skill.`

  return (
    <section className="rounded-lg border border-border bg-card p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">
            {skill.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {skill.description}
          </p>
        </div>
      </header>

      <div className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground">
        <div>
          <p className="font-medium text-foreground">Ask Claude</p>
          <p className="mt-0.5 text-xs">
            Any Claude connected to the app (claude.ai, the desktop app, Claude
            Code). Add the details, e.g. which event.
          </p>
          <div className="mt-1.5 flex items-start gap-2">
            <p className="min-w-0 flex-1 rounded-md bg-muted px-2.5 py-1.5 text-xs text-foreground">
              {request}
            </p>
            <CopyButton value={request} label="Copy the request" />
          </div>
        </div>
        <div>
          <p className="font-medium text-foreground">Or pick the prompt</p>
          <p className="mt-0.5 text-xs">
            In clients that list MCP prompts — in Claude Code, type{' '}
            <code className="rounded bg-muted px-1">/</code> and choose{' '}
            <code className="rounded bg-muted px-1">{skill.promptName}</code>{' '}
            under the ShrutiBook server.
          </p>
        </div>
      </div>

      <details className="group mt-4 rounded-md border border-border">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium text-foreground hover:bg-muted [&::-webkit-details-marker]:hidden">
          Full instructions
          <ChevronDown
            className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <pre className="max-h-[32rem] overflow-auto border-t border-border px-3 py-2 font-mono text-xs whitespace-pre-wrap text-muted-foreground">
          {skill.body}
        </pre>
      </details>
    </section>
  )
}
