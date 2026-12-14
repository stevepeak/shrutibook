import { type Recurrence, recurrenceLabel } from '@app/utils'
import {
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Repeat,
  Ticket,
} from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'

import { formatLongEventDate } from '@/lib/songbook/format-date'

import { formatCost, formatTimeRange, TOWN_LABELS } from './format'

type CommunityEventCardProps = {
  readonly event: {
    readonly town: 'mancos' | 'dolores'
    readonly name: string
    readonly host: string
    /** The first day, for a repeating event. */
    readonly date: string
    readonly recurrence: Recurrence | null
    readonly recurrenceUntil: string | null
    /** When it next happens, if known (the public calendar knows). */
    readonly nextDate?: string
    readonly startTime: string
    readonly endTime: string | null
    readonly venue: string | null
    readonly description: string
    readonly cost: 'free' | 'donation' | 'paid'
    readonly costDetails: string | null
    readonly registrationUrl: string | null
    readonly flyerUrl: string | null
    readonly images: readonly { url: string; isAiGenerated: boolean }[]
  }
  /** Extra content at the bottom, e.g. the admin's review buttons. */
  readonly children?: ReactNode
}

/**
 * One community event: its details, flyer, and the social images — each
 * marked AI-generated or not, with a download link for posting.
 */
export function CommunityEventCard({
  event,
  children,
}: CommunityEventCardProps): ReactElement {
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5">
      <header className="flex flex-col gap-1">
        <span className="text-xs font-semibold tracking-wide text-primary uppercase">
          {TOWN_LABELS[event.town]} ·{' '}
          {event.recurrence
            ? recurrenceLabel({
                date: event.date,
                recurrence: event.recurrence,
              })
            : formatLongEventDate(event.date)}
        </span>
        <h3 className="text-lg font-semibold">{event.name}</h3>
        <span className="text-sm text-muted-foreground">
          Hosted by {event.host}
        </span>
      </header>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {event.recurrence ? (
          <li className="inline-flex items-center gap-1">
            <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
            {event.nextDate
              ? `Next: ${formatLongEventDate(event.nextDate)}`
              : `Starts ${formatLongEventDate(event.date)}`}
            {event.recurrenceUntil
              ? ` · until ${formatLongEventDate(event.recurrenceUntil)}`
              : null}
          </li>
        ) : null}
        <li className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {formatTimeRange(event)}
        </li>
        {event.venue ? (
          <li className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {event.venue}
          </li>
        ) : null}
        <li className="inline-flex items-center gap-1">
          <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
          {formatCost(event)}
        </li>
      </ul>

      <p className="text-sm whitespace-pre-line">{event.description}</p>

      {event.registrationUrl ? (
        <a
          href={event.registrationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary hover:text-primary-hover"
        >
          Register
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      ) : null}

      {event.flyerUrl ? (
        <a href={event.flyerUrl} target="_blank" rel="noopener noreferrer">
          <img
            src={event.flyerUrl}
            alt={`Flyer for ${event.name}`}
            className="max-h-96 w-auto rounded-md border border-border"
          />
        </a>
      ) : null}

      {event.images.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Images for social media
          </h4>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {event.images.map((image) => (
              <li key={image.url} className="flex flex-col gap-1">
                <img
                  src={image.url}
                  alt=""
                  className="aspect-square w-full rounded-md border border-border object-cover"
                />
                <span
                  className={
                    image.isAiGenerated
                      ? 'w-fit rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                      : 'w-fit rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground'
                  }
                >
                  {image.isAiGenerated ? 'AI-generated' : 'Not AI-generated'}
                </span>
                <a
                  href={image.url}
                  download
                  className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  Download
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Some accounts do not post AI-generated images.
          </p>
        </section>
      ) : null}

      {children}
    </article>
  )
}
