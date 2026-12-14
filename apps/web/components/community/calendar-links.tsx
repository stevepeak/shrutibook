'use client'

import { CalendarPlus, Check, Copy } from 'lucide-react'
import { type ReactElement, useState } from 'react'

type CalendarLinksProps = {
  /** The absolute `https://…/community/calendar.ics` feed, already filtered. */
  readonly feedUrl: string
  /** What the feed covers, e.g. "Mancos events". */
  readonly label: string
}

const linkClass =
  'inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm hover:bg-muted'

/**
 * Ways to subscribe to the community calendar: Google, Apple / Outlook
 * (`webcal://`), or copying the feed link to paste anywhere.
 */
export function CalendarLinks({
  feedUrl,
  label,
}: CalendarLinksProps): ReactElement {
  const [isCopied, setIsCopied] = useState(false)
  const webcalUrl = feedUrl.replace(/^https?:/, 'webcal:')
  const googleUrl = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`

  async function copy(): Promise<void> {
    await navigator.clipboard.writeText(feedUrl)
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2000)
  }

  return (
    <section className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-4">
      <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
        <CalendarPlus className="h-4 w-4" aria-hidden="true" />
        Add {label} to your calendar
      </h2>
      <p className="text-xs text-muted-foreground">
        Subscribe once and new events show up on their own.
      </p>
      <div className="flex flex-wrap gap-2">
        <a
          href={googleUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Google Calendar
        </a>
        <a href={webcalUrl} className={linkClass}>
          Apple / Outlook
        </a>
        <button type="button" onClick={() => void copy()} className={linkClass}>
          {isCopied ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isCopied ? 'Copied' : 'Copy link'}
        </button>
      </div>
    </section>
  )
}
