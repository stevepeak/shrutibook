/** `19:00` → `7pm`, `19:30` → `7:30pm`. */
function formatTime(time: string): string {
  const [h = 0, m = 0] = time.split(':').map(Number)
  const suffix = h < 12 ? 'am' : 'pm'
  const hour = h % 12 || 12
  return m
    ? `${hour}:${String(m).padStart(2, '0')}${suffix}`
    : `${hour}${suffix}`
}

/** `7pm`, or `7pm–9:30pm` with an end time. */
export function formatTimeRange(args: {
  startTime: string
  endTime: string | null
}): string {
  const start = formatTime(args.startTime)
  return args.endTime ? `${start}–${formatTime(args.endTime)}` : start
}

/** `Free`, `Donation · $10 suggested`, `$15`. */
export function formatCost(args: {
  cost: 'free' | 'donation' | 'paid'
  costDetails: string | null
}): string {
  if (args.cost === 'free') return 'Free'
  if (args.cost === 'donation') {
    return args.costDetails ? `Donation · ${args.costDetails}` : 'Donation'
  }
  return args.costDetails ?? 'Paid'
}

export const TOWN_LABELS = { mancos: 'Mancos', dolores: 'Dolores' } as const

/** Towns shown as "coming soon" — not open for events yet. */
export const COMING_SOON_TOWNS = ['Durango', 'Cortez'] as const
