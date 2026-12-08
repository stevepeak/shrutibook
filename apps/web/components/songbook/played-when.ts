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

/** The song list's "Played" filter, newest first. */
export const PLAYED_BUCKETS = [
  'This week',
  'This month',
  '1–3 months ago',
  'Over 3 months ago',
  'Never',
] as const
export type PlayedBucket = (typeof PLAYED_BUCKETS)[number]

/** Which "Played" filter a song falls under, from when it was last played. */
export function playedBucket(args: {
  lastPlayedAt: number | null
  now: number
}): PlayedBucket {
  if (args.lastPlayedAt === null) return 'Never'
  const days = (args.now - args.lastPlayedAt) / DAY_MS
  if (days < 7) return 'This week'
  if (days < 30) return 'This month'
  if (days < 90) return '1–3 months ago'
  return 'Over 3 months ago'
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
