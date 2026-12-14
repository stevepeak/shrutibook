import { type Recurrence, weekdayIndex, weekOfMonth } from '@app/utils'

/**
 * The community calendar as an iCalendar (RFC 5545) feed, for subscribing
 * from Google, Apple or Outlook calendars. Pure, so it's testable.
 */

type CalendarEvent = {
  id: string
  town: 'mancos' | 'dolores'
  name: string
  host: string
  date: string
  recurrence: Recurrence | null
  recurrenceUntil: string | null
  startTime: string
  endTime: string | null
  venue: string | null
  description: string
  cost: 'free' | 'donation' | 'paid'
  costDetails: string | null
  registrationUrl: string | null
}

const TZID = 'America/Denver'
const TOWN_NAMES = { mancos: 'Mancos', dolores: 'Dolores' } as const

/** Mountain Time, so times read right in every calendar app. */
const VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  `TZID:${TZID}`,
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:-0700',
  'TZOFFSETTO:-0600',
  'TZNAME:MDT',
  'DTSTART:19700308T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:-0600',
  'TZOFFSETTO:-0700',
  'TZNAME:MST',
  'DTSTART:19701101T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
]

/** Escapes a TEXT value: backslash, `;`, `,` and newlines. */
function escapeText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\;')
    .replaceAll(',', '\\,')
    .replaceAll(/\r?\n/g, '\\n')
}

/** Folds a content line to 75 octets, continuing with a space. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line)
  if (bytes.length <= 75) return line
  const parts: string[] = []
  let current = ''
  let size = 0
  for (const char of line) {
    const charSize = new TextEncoder().encode(char).length
    // Continuation lines start with a space, which counts toward the 75.
    if (size + charSize > (parts.length === 0 ? 75 : 74)) {
      parts.push(current)
      current = ''
      size = 0
    }
    current += char
    size += charSize
  }
  parts.push(current)
  return parts.join('\r\n ')
}

/** `2027-06-01` + `19:00` → `20270601T190000`. */
function localDateTime(date: string, time: string): string {
  return `${date.replaceAll('-', '')}T${time.replace(':', '')}00`
}

/** `UTC now` as `20271214T170000Z`. */
function utcStamp(now: Date): string {
  return `${now.toISOString().replaceAll(/[-:]/g, '').slice(0, 15)}Z`
}

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const

/**
 * The RRULE for a repeating event, e.g. `FREQ=WEEKLY;BYDAY=TH`. UNTIL must be
 * UTC when DTSTART has a TZID: the end of the last day in Mountain Time is
 * at most 06:59:59Z the next day.
 */
function rrule(event: CalendarEvent): string | null {
  if (!event.recurrence) return null
  const day = BYDAY[weekdayIndex(event.date)] ?? 'SU'
  const parts =
    event.recurrence === 'monthly'
      ? ['FREQ=MONTHLY', `BYDAY=${weekOfMonth(event.date)}${day}`]
      : [
          'FREQ=WEEKLY',
          ...(event.recurrence === 'biweekly' ? ['INTERVAL=2'] : []),
          `BYDAY=${day}`,
        ]
  if (event.recurrenceUntil) {
    const next = new Date(`${event.recurrenceUntil}T00:00:00Z`)
    next.setUTCDate(next.getUTCDate() + 1)
    const untilDay = next.toISOString().slice(0, 10).replaceAll('-', '')
    parts.push(`UNTIL=${untilDay}T065959Z`)
  }
  return `RRULE:${parts.join(';')}`
}

function costLine(event: CalendarEvent): string {
  if (event.cost === 'free') return 'Free'
  if (event.cost === 'donation') {
    return event.costDetails ? `Donation (${event.costDetails})` : 'Donation'
  }
  return event.costDetails ?? 'Paid'
}

function eventLines(args: {
  event: CalendarEvent
  uidDomain: string
  pageUrl: string
  stamp: string
}): string[] {
  const { event } = args
  const description = [
    `Hosted by ${event.host}`,
    `Cost: ${costLine(event)}`,
    event.registrationUrl ? `Register: ${event.registrationUrl}` : null,
    '',
    event.description,
  ]
    .filter((line) => line !== null)
    .join('\n')
  const town = `${TOWN_NAMES[event.town]}, CO`
  const repeat = rrule(event)
  return [
    'BEGIN:VEVENT',
    `UID:${event.id}@${args.uidDomain}`,
    `DTSTAMP:${args.stamp}`,
    `DTSTART;TZID=${TZID}:${localDateTime(event.date, event.startTime)}`,
    // No end time: two hours, so it shows as a block, not a sliver.
    event.endTime && event.endTime > event.startTime
      ? `DTEND;TZID=${TZID}:${localDateTime(event.date, event.endTime)}`
      : 'DURATION:PT2H',
    ...(repeat ? [repeat] : []),
    `SUMMARY:${escapeText(event.name)}`,
    `LOCATION:${escapeText(event.venue ? `${event.venue}, ${town}` : town)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${event.registrationUrl ?? args.pageUrl}`,
    'END:VEVENT',
  ]
}

/** The whole feed, CRLF-separated as the spec requires. */
export function buildCommunityCalendar(args: {
  events: readonly CalendarEvent[]
  /** e.g. "Mancos & Dolores community events". */
  name: string
  /** The `/community` page, linked from events without a registration link. */
  pageUrl: string
  now?: Date
}): string {
  const uidDomain = new URL(args.pageUrl).hostname
  const stamp = utcStamp(args.now ?? new Date())
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ShrutiBook//Community calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(args.name)}`,
    `X-WR-TIMEZONE:${TZID}`,
    // Ask subscribed apps to check for new events a few times a day.
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'X-PUBLISHED-TTL:PT6H',
    ...VTIMEZONE,
    ...args.events.flatMap((event) =>
      eventLines({ event, uidDomain, pageUrl: args.pageUrl, stamp }),
    ),
    'END:VCALENDAR',
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}
