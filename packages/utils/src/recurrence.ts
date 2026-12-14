// Repeating events, e.g. "every Thursday". Calendar days are `YYYY-MM-DD`
// strings, worked on as UTC dates so the result never depends on where the
// code runs.

/** `monthly` repeats on the same weekday of the month, e.g. the 2nd Thursday. */
export const RECURRENCES = ['weekly', 'biweekly', 'monthly'] as const
export type Recurrence = (typeof RECURRENCES)[number]

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const
const ORDINALS = ['1st', '2nd', '3rd', '4th'] as const
const DAY_MS = 24 * 60 * 60 * 1000

function toUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`)
}

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** 0 (Sunday) – 6 (Saturday). */
export function weekdayIndex(date: string): number {
  return toUtc(date).getUTCDay()
}

/**
 * Which of its month's weekdays `date` is: 1–4, or -1 for a 5th, which
 * repeats as "the last" (not every month has a 5th).
 */
export function weekOfMonth(date: string): number {
  const n = Math.ceil(toUtc(date).getUTCDate() / 7)
  return n > 4 ? -1 : n
}

/** "Every Thursday", "Every other Thursday", "2nd Thursday of the month". */
export function recurrenceLabel(args: {
  date: string
  recurrence: Recurrence
}): string {
  const weekday = WEEKDAYS[weekdayIndex(args.date)] ?? ''
  if (args.recurrence === 'weekly') return `Every ${weekday}`
  if (args.recurrence === 'biweekly') return `Every other ${weekday}`
  const n = weekOfMonth(args.date)
  const nth = n === -1 ? 'Last' : ORDINALS[n - 1]
  return `${nth} ${weekday} of the month`
}

/** The `n`th (or, for -1, the last) `weekday` of a month, as a date. */
function nthWeekday(args: {
  year: number
  month: number
  weekday: number
  n: number
}): Date {
  if (args.n === -1) {
    const last = new Date(Date.UTC(args.year, args.month + 1, 0))
    const back = (last.getUTCDay() - args.weekday + 7) % 7
    return new Date(last.getTime() - back * DAY_MS)
  }
  const first = new Date(Date.UTC(args.year, args.month, 1))
  const ahead = (args.weekday - first.getUTCDay() + 7) % 7
  return new Date(Date.UTC(args.year, args.month, 1 + ahead + 7 * (args.n - 1)))
}

/**
 * The first time the event happens on or after `from`: `date` itself for a
 * one-off, else its next repeat. `null` once it's over (`until` included).
 */
export function nextOccurrence(args: {
  date: string
  recurrence: Recurrence | null
  until: string | null
  from: string
}): string | null {
  const next = args.date >= args.from ? args.date : repeatAfter(args)
  return next && (!args.until || next <= args.until) ? next : null
}

/** The first repeat on or after `from`, for an event that started before it. */
function repeatAfter(args: {
  date: string
  recurrence: Recurrence | null
  from: string
}): string | null {
  if (!args.recurrence) return null
  const start = toUtc(args.date)
  const from = toUtc(args.from)
  if (args.recurrence !== 'monthly') {
    const step = args.recurrence === 'weekly' ? 7 : 14
    const days = Math.round((from.getTime() - start.getTime()) / DAY_MS)
    const steps = Math.ceil(days / step)
    return toDay(new Date(start.getTime() + steps * step * DAY_MS))
  }
  const weekday = start.getUTCDay()
  const n = weekOfMonth(args.date)
  for (let i = 0; i < 2; i++) {
    const candidate = nthWeekday({
      year: from.getUTCFullYear(),
      month: from.getUTCMonth() + i,
      weekday,
      n,
    })
    if (candidate >= from) return toDay(candidate)
  }
  return null
}
