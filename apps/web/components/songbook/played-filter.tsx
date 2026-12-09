'use client'

import { Check, Music, X } from 'lucide-react'
import { type ReactElement, useEffect, useRef, useState } from 'react'

import { PLAY_INSTRUMENT_IDS, PLAY_INSTRUMENT_INFO } from './play-instruments'
import {
  type LastPlayed,
  matchesPlayed,
  PLAYED_WINDOW_LABEL,
  PLAYED_WINDOWS,
  type PlayedFilter,
} from './played-when'

const POPOVER_WIDTH = 256

const DEFAULT_FILTER: PlayedFilter = {
  isPlayed: true,
  instrument: 'guitar',
  within: 'week',
}

type PlayedFilterChipProps = {
  readonly value: PlayedFilter | null
  readonly onChange: (value: PlayedFilter | null) => void
  /** Every song, to count how many each choice leaves. */
  readonly songs: readonly { readonly lastPlayed: LastPlayed }[]
  readonly now: number
}

/** "Played" / "Not played", or "Never" for not played ever. */
function directionLabel(args: { filter: PlayedFilter }): string {
  if (args.filter.isPlayed) return 'Played'
  return args.filter.within === 'ever' ? 'Never played' : 'Not played'
}

/**
 * The song list's "Played" filter, read as a sentence: "Not played · on
 * guitar · this week". Tap the first word to flip played ⇄ not played; tap
 * the rest to pick the instrument and how far back to look.
 */
export function PlayedFilterChip({
  value,
  onChange,
  songs,
  now,
}: PlayedFilterChipProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isAlignedRight, setIsAlignedRight] = useState(false)
  // Choices made before a window is picked, while the filter is still off.
  const [draft, setDraft] = useState(DEFAULT_FILTER)
  const current = value ?? draft
  const update = (patch: Partial<PlayedFilter>) => {
    if (value) onChange({ ...value, ...patch })
    else setDraft({ ...draft, ...patch })
  }
  const Icon =
    current.instrument === null
      ? Music
      : PLAY_INSTRUMENT_INFO[current.instrument].icon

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

  const open = () => {
    const left = ref.current?.getBoundingClientRect().left ?? 0
    setIsAlignedRight(
      left + POPOVER_WIDTH > document.documentElement.clientWidth,
    )
    setIsOpen(!isOpen)
  }

  const segment = (args: { isOn: boolean }) =>
    `inline-flex flex-1 items-center justify-center gap-1.5 rounded px-2 py-1 text-sm ${
      args.isOn
        ? 'bg-card font-medium text-foreground shadow-sm'
        : 'text-muted-foreground hover:text-foreground'
    }`

  return (
    <div ref={ref} className="relative">
      <div
        className={`inline-flex items-center rounded-full border px-1 text-sm transition-colors ${
          value
            ? 'border-solid border-primary/40 bg-primary/5 text-foreground'
            : 'border-dashed border-input bg-card text-muted-foreground hover:text-foreground'
        }`}
      >
        {value ? (
          <>
            <button
              type="button"
              onClick={() => onChange({ ...value, isPlayed: !value.isPlayed })}
              title={value.isPlayed ? 'Show not played' : 'Show played'}
              className={`inline-flex items-center gap-1.5 rounded-full py-1.5 pr-1.5 pl-2.5 font-medium hover:text-primary focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none ${
                value.isPlayed ? '' : 'text-primary'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {directionLabel({ filter: value })}
            </button>
            <button
              type="button"
              aria-label="Change the played filter"
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              onClick={open}
              className="inline-flex items-center gap-1 rounded-full py-1.5 pr-1.5 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
            >
              {value.instrument === null ? null : (
                <span className="rounded-md bg-muted px-1.5 text-xs">
                  on{' '}
                  {PLAY_INSTRUMENT_INFO[value.instrument].label.toLowerCase()}
                </span>
              )}
              {value.within === 'ever' ? null : (
                <span className="rounded-md bg-muted px-1.5 text-xs">
                  {PLAYED_WINDOW_LABEL[value.within]}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(value)
                onChange(null)
              }}
              aria-label="Clear played filter"
              className="mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </>
        ) : (
          <button
            type="button"
            aria-label="Filter by played"
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            onClick={open}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            Played
          </button>
        )}
      </div>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="Played filter"
          style={{ width: POPOVER_WIDTH }}
          className={`${isAlignedRight ? 'right-0' : 'left-0'} absolute top-full z-20 mt-1 flex flex-col gap-2 rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-md`}
        >
          <div className="flex rounded-md bg-muted p-0.5">
            {[true, false].map((isPlayed) => (
              <button
                key={String(isPlayed)}
                type="button"
                aria-pressed={current.isPlayed === isPlayed}
                onClick={() => update({ isPlayed })}
                className={segment({ isOn: current.isPlayed === isPlayed })}
              >
                {isPlayed ? 'Played' : 'Not played'}
              </button>
            ))}
          </div>
          <div className="flex rounded-md bg-muted p-0.5">
            {[...PLAY_INSTRUMENT_IDS, null].map((instrument) => {
              const info =
                instrument === null ? null : PLAY_INSTRUMENT_INFO[instrument]
              const InstrumentIcon = info?.icon ?? Music
              return (
                <button
                  key={instrument ?? 'any'}
                  type="button"
                  title={info?.title ?? 'Any instrument'}
                  aria-pressed={current.instrument === instrument}
                  onClick={() => update({ instrument })}
                  className={segment({
                    isOn: current.instrument === instrument,
                  })}
                >
                  <InstrumentIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  {info?.label ?? 'Any'}
                </button>
              )
            })}
          </div>
          <ul className="flex flex-col">
            {PLAYED_WINDOWS.map((within) => {
              const option = { ...current, within }
              const isSelected = value?.within === within
              const count = songs.filter((song) =>
                matchesPlayed({
                  filter: option,
                  lastPlayed: song.lastPlayed,
                  now,
                }),
              ).length
              return (
                <li key={within}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(option)
                      setIsOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted"
                  >
                    <Check
                      className={`h-4 w-4 shrink-0 text-primary ${isSelected ? '' : 'invisible'}`}
                      aria-hidden="true"
                    />
                    <span className="first-letter:uppercase">
                      {within === 'ever' && !current.isPlayed
                        ? 'never'
                        : PLAYED_WINDOW_LABEL[within]}
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                      {count}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
