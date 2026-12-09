import type { PlayInstrument } from '@app/db'

const DAY_MS = 24 * 60 * 60 * 1000

/** How long ago a song was played, e.g. "today", "3 days ago", "2 months ago". */
export function playedAgo(args: { at: number; now: number }): string {
  const days = Math.floor((args.now - args.at) / DAY_MS)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 14) return `${days} days ago`
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`
  if (days < 365) return `${Math.floor(days / 30)} months ago`
  const years = Math.floor(days / 365)
  return years === 1 ? 'a year ago' : `${years} years ago`
}

/** How far back the "Played" filter looks. */
export const PLAYED_WINDOWS = ['today', 'week', 'month', 'ever'] as const
export type PlayedWindow = (typeof PLAYED_WINDOWS)[number]

export const PLAYED_WINDOW_LABEL: Record<PlayedWindow, string> = {
  today: 'today',
  week: 'this week',
  month: 'this month',
  ever: 'ever',
}

/** The song list's "Played" filter, e.g. not played on guitar this week. */
export type PlayedFilter = {
  readonly isPlayed: boolean
  /** `null` counts a play on any instrument. */
  readonly instrument: PlayInstrument | null
  readonly within: PlayedWindow
}

/** When a song was last played on each instrument (ms). */
export type LastPlayed = Partial<Record<PlayInstrument, number>>

/** When a song was last played on `instrument`, or on anything for `null`. */
export function lastPlayedOn(args: {
  lastPlayed: LastPlayed
  instrument: PlayInstrument | null
}): number | null {
  if (args.instrument !== null) return args.lastPlayed[args.instrument] ?? null
  const times = Object.values(args.lastPlayed)
  return times.length === 0 ? null : Math.max(...times)
}

/** The earliest play that counts as within the window (ms): local midnight
 * for today, the last 7 or 30 days for week and month. */
function windowStart(args: { within: PlayedWindow; now: number }): number {
  switch (args.within) {
    case 'today':
      return new Date(args.now).setHours(0, 0, 0, 0)
    case 'week':
      return args.now - 7 * DAY_MS
    case 'month':
      return args.now - 30 * DAY_MS
    case 'ever':
      return -Infinity
  }
}

/** Whether a song passes the "Played" filter. */
export function matchesPlayed(args: {
  filter: PlayedFilter
  lastPlayed: LastPlayed
  now: number
}): boolean {
  const at = lastPlayedOn({
    lastPlayed: args.lastPlayed,
    instrument: args.filter.instrument,
  })
  const isWithin =
    at !== null &&
    at >= windowStart({ within: args.filter.within, now: args.now })
  return isWithin === args.filter.isPlayed
}

/** How often plays come, e.g. "about every 4 days"; `null` under 2 plays.
 * `plays` are ms, newest first. */
export function playCadence(args: { plays: readonly number[] }): string | null {
  const newest = args.plays[0]
  const oldest = args.plays.at(-1)
  if (args.plays.length < 2 || newest === undefined || oldest === undefined) {
    return null
  }
  const days = (newest - oldest) / DAY_MS / (args.plays.length - 1)
  if (days < 1) return 'more than once a day'
  const rounded = Math.round(days)
  return rounded === 1 ? 'about every day' : `about every ${rounded} days`
}

/** How many plays fell in the last `days` days. */
export function playsWithin(args: {
  plays: readonly number[]
  days: number
  now: number
}): number {
  return args.plays.filter((at) => args.now - at < args.days * DAY_MS).length
}
