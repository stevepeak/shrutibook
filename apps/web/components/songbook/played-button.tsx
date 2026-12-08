'use client'

import { ChevronDown, Guitar, X } from 'lucide-react'
import { type ReactElement, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { trpc } from '@/lib/trpc'

import { playCadence, playedAgo, playsWithin } from './played-when'

type PlayedButtonProps = {
  readonly songId: string
}

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

/**
 * The song page's "Played" split button: the left half logs that you just
 * played the song (on guitar, for now); the right half says when you last
 * did and opens how often you play it.
 */
export function PlayedButton({ songId }: PlayedButtonProps): ReactElement {
  const utils = trpc.useUtils()
  const plays = trpc.songPlays.list.useQuery({ songId })
  const ref = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  // Fixed for the visit; a play logged since reads as "today" anyway.
  const [now] = useState(Date.now)
  const refresh = async () => {
    await utils.songPlays.list.invalidate({ songId })
    await utils.songs.list.invalidate()
  }
  const remove = trpc.songPlays.delete.useMutation({
    onSuccess: refresh,
    onError: () => toast.error('Could not remove the play — try again.'),
  })
  const log = trpc.songPlays.log.useMutation({
    onSuccess: async ({ id }) => {
      await refresh()
      toast.success('Logged a play on guitar', {
        action: { label: 'Undo', onClick: () => remove.mutate({ id }) },
      })
    },
    onError: () => toast.error('Could not log the play — try again.'),
  })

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

  const times = (plays.data ?? []).map((p) => p.playedAt)
  const last = times[0]
  const cadence = playCadence({ plays: times })

  return (
    <div ref={ref} className="relative">
      <div className="inline-flex h-9 shrink-0 items-stretch rounded-md border border-border text-sm text-muted-foreground">
        <button
          type="button"
          disabled={log.isPending}
          // TODO: pick the instrument; always guitar for now.
          onClick={() => log.mutate({ songId, instrument: 'guitar' })}
          title="Log that you just played this on guitar"
          className="inline-flex items-center gap-1.5 rounded-l-md px-2.5 hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          <Guitar className="h-4 w-4" aria-hidden="true" />
          Played
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          title="How often you play this"
          className="inline-flex items-center gap-1 rounded-r-md border-l border-border px-2 hover:bg-muted hover:text-foreground"
        >
          <span className="hidden whitespace-nowrap sm:inline">
            {plays.isLoading
              ? '…'
              : last === undefined
                ? 'Never'
                : playedAgo({ at: last, now })}
          </span>
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="Your plays of this song"
          className="absolute top-full right-0 z-20 mt-1 flex w-72 flex-col gap-3 rounded-md border border-border bg-popover p-3 text-sm text-popover-foreground shadow-md"
        >
          {times.length === 0 ? (
            <p className="text-muted-foreground">
              You haven&apos;t logged a play yet. Press{' '}
              <span className="font-medium text-foreground">Played</span> after
              you play it.
            </p>
          ) : (
            <>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  {
                    label: 'This week',
                    value: playsWithin({ plays: times, days: 7, now }),
                  },
                  {
                    label: '30 days',
                    value: playsWithin({ plays: times, days: 30, now }),
                  },
                  { label: 'All time', value: times.length },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-md bg-muted py-2">
                    <dd className="text-lg font-semibold text-foreground tabular-nums">
                      {stat.value}
                    </dd>
                    <dt className="text-xs text-muted-foreground">
                      {stat.label}
                    </dt>
                  </div>
                ))}
              </dl>
              {cadence ? (
                <p className="text-muted-foreground">
                  You play this {cadence}.
                </p>
              ) : null}
              <ul className="flex max-h-56 flex-col overflow-y-auto">
                {(plays.data ?? []).map((play) => (
                  <li
                    key={play.id}
                    className="group flex items-center gap-2 rounded px-1 py-1 hover:bg-muted"
                  >
                    <Guitar
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-label={play.instrument}
                    />
                    <span className="text-foreground">
                      {DATE_FORMAT.format(play.playedAt)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {playedAgo({ at: play.playedAt, now })}
                    </span>
                    <button
                      type="button"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate({ id: play.id })}
                      aria-label="Remove this play"
                      className="ml-auto inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
