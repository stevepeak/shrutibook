'use client'

import { type ReactElement, useEffect, useRef, useState } from 'react'

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
]

/** "3 days ago", "last week", "now". */
function timeAgo(args: { date: Date }): string {
  const seconds = (args.date.getTime() - Date.now()) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return relative.format(Math.round(seconds / size), unit)
    }
  }
  return relative.format(0, 'second')
}

type FanLastSentProps = { readonly lastMessagedAt: string | null }

/** When the fan was last messaged; click for the exact date. Set through
 * the MCP's mark_fan_messaged. */
export function FanLastSent({
  lastMessagedAt,
}: FanLastSentProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === 'Escape'
          : !(e.target instanceof Node && ref.current?.contains(e.target))
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [isOpen])

  if (!lastMessagedAt) {
    return <span className="px-2 text-muted-foreground">Never</span>
  }

  const date = new Date(lastMessagedAt)
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="rounded-md px-2 py-1.5 whitespace-nowrap hover:bg-muted"
      >
        {timeAgo({ date })}
      </button>
      {isOpen && (
        <div
          role="dialog"
          aria-label="Last sent"
          className="absolute top-full left-0 z-30 mt-1 rounded-md border bg-popover p-3 text-popover-foreground shadow-md"
        >
          <p className="text-xs text-muted-foreground">Last sent</p>
          <time dateTime={lastMessagedAt} className="whitespace-nowrap">
            {date.toLocaleString(undefined, {
              dateStyle: 'full',
              timeStyle: 'short',
            })}
          </time>
        </div>
      )}
    </div>
  )
}
