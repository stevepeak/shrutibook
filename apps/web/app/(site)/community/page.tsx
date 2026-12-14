import { CalendarPlus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { CalendarLinks } from '@/components/community/calendar-links'
import { CommunityEventCard } from '@/components/community/community-event-card'
import { COMING_SOON_TOWNS, TOWN_LABELS } from '@/components/community/format'
import { resourceUrl } from '@/lib/mcp-resources'
import { visitorCaller } from '@/lib/public-event'

export const metadata: Metadata = {
  title: 'Mancos & Dolores community calendar',
  description: 'Upcoming community events in Mancos and Dolores, Colorado.',
}

// Reads D1 per request.
export const dynamic = 'force-dynamic'

type PageProps = { searchParams: Promise<{ town?: string }> }

const FILTERS = [
  { town: null, label: 'All' },
  { town: 'mancos', label: TOWN_LABELS.mancos },
  { town: 'dolores', label: TOWN_LABELS.dolores },
] as const

/** The public calendar: approved community events, soonest first. */
export default async function CommunityCalendarPage({
  searchParams,
}: PageProps) {
  const { town: townParam } = await searchParams
  const town =
    townParam === 'mancos' || townParam === 'dolores' ? townParam : null
  const caller = await visitorCaller()
  const events = await caller.communityEvents.upcoming({ town })

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10 md:py-16">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight">
          Mancos &amp; Dolores community calendar
        </h1>
        <p className="text-muted-foreground">
          What&apos;s happening around town. Hosting something?
        </p>
        <Link
          href="/community/submit"
          className="inline-flex w-fit items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          Submit an event
        </Link>
      </header>

      <nav className="flex flex-wrap gap-2" aria-label="Filter by town">
        {FILTERS.map((filter) => (
          <Link
            key={filter.label}
            href={filter.town ? `/community?town=${filter.town}` : '/community'}
            aria-current={filter.town === town ? 'page' : undefined}
            className="rounded-full border border-border px-3 py-1 text-sm hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
          >
            {filter.label}
          </Link>
        ))}
        {COMING_SOON_TOWNS.map((label) => (
          <span
            key={label}
            aria-disabled="true"
            className="cursor-not-allowed rounded-full border border-dashed border-border px-3 py-1 text-sm text-muted-foreground"
          >
            {label} <span className="text-xs">· coming soon</span>
          </span>
        ))}
      </nav>

      <CalendarLinks
        feedUrl={resourceUrl(
          town
            ? `/community/calendar.ics?town=${town}`
            : '/community/calendar.ics',
        )}
        label={town ? `${TOWN_LABELS[town]} events` : 'these events'}
      />

      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No upcoming events yet — be the first to add one.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {events.map((event) => (
            <li key={event.id}>
              <CommunityEventCard event={event} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
