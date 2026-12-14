import { buildCommunityCalendar } from '@/lib/community-calendar'
import { resourceUrl } from '@/lib/mcp-resources'
import { visitorCaller } from '@/lib/public-event'

const NAMES = {
  mancos: 'Mancos community events',
  dolores: 'Dolores community events',
  all: 'Mancos & Dolores community events',
} as const

/**
 * The community calendar as a subscribable iCalendar feed:
 * `/community/calendar.ics`, or `?town=mancos` / `?town=dolores` for one
 * town. Approved upcoming events only — the same as the `/community` page.
 */
export async function GET(req: Request): Promise<Response> {
  const param = new URL(req.url).searchParams.get('town')
  const town = param === 'mancos' || param === 'dolores' ? param : null
  const caller = await visitorCaller()
  const events = await caller.communityEvents.upcoming({ town })
  const body = buildCommunityCalendar({
    events,
    name: NAMES[town ?? 'all'],
    pageUrl: resourceUrl(town ? `/community?town=${town}` : '/community'),
  })
  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="${town ?? 'community'}-events.ics"`,
      'Cache-Control': 'public, max-age=900',
    },
  })
}
