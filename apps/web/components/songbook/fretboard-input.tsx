import { GUITAR_TUNING } from '@/lib/songbook/chord-identify'
import { pitchName } from '@/lib/songbook/piano'

const FRET_COUNT = 12
const FRETS = Array.from({ length: FRET_COUNT }, (_, i) => i + 1)
const MARKERS = new Set([3, 5, 7, 9, 12])
const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'] as const
/** High e on top, as in a tab. */
const STRINGS_TOP_DOWN = [5, 4, 3, 2, 1, 0] as const

interface FretboardInputProps {
  /** Per string, low E first: the fret held (0 = open), or null = muted. */
  frets: readonly (number | null)[]
  onChange: (frets: (number | null)[]) => void
}

/** A guitar neck to place fingers on: one note per string, tap a fret to
 * hold it (again to mute the string), tap the nut column to switch a string
 * between open and muted. */
export function FretboardInput({ frets, onChange }: FretboardInputProps) {
  const set = (args: { string: number; fret: number | null }) => {
    onChange(frets.map((f, i) => (i === args.string ? args.fret : f)))
  }

  return (
    <div className="overflow-x-auto pb-1">
      <div
        className="grid min-w-[34rem] select-none"
        style={{
          gridTemplateColumns: `2.25rem repeat(${FRET_COUNT}, minmax(2.25rem, 1fr))`,
        }}
      >
        {STRINGS_TOP_DOWN.map((string) => {
          const held = frets[string] ?? null
          const open = GUITAR_TUNING[string] ?? 0
          const label = STRING_NAMES[string] ?? ''
          return (
            <div key={string} className="contents">
              <button
                type="button"
                onClick={() => set({ string, fret: held === 0 ? null : 0 })}
                aria-label={`${label} string: ${held === 0 ? 'open' : held === null ? 'muted' : `fret ${held}`}. Tap to ${held === 0 ? 'mute' : 'play open'}`}
                className="flex h-9 items-center justify-center gap-0.5 border-r-4 border-stone-400 text-xs font-semibold dark:border-stone-500"
              >
                <span className="w-2.5 text-muted-foreground">{label}</span>
                <span
                  className={`flex size-5 items-center justify-center rounded-full text-[11px] ${
                    held === 0
                      ? 'border-2 border-primary text-primary'
                      : held === null
                        ? 'text-muted-foreground'
                        : 'text-transparent'
                  }`}
                >
                  {held === null ? '✕' : 'O'}
                </span>
              </button>
              {FRETS.map((fret) => {
                const isHeld = held === fret
                return (
                  <button
                    key={fret}
                    type="button"
                    onClick={() => set({ string, fret: isHeld ? null : fret })}
                    aria-label={`${label} string, fret ${fret}`}
                    aria-pressed={isHeld}
                    className="group relative flex h-9 items-center justify-center border-r border-stone-300 bg-amber-50/60 dark:border-stone-600 dark:bg-amber-950/20"
                  >
                    {/* The string, thicker for the low ones. */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-stone-500 dark:bg-stone-400"
                      style={{ height: `${1 + (5 - string) * 0.3}px` }}
                    />
                    {isHeld ? (
                      <span className="relative z-10 flex size-7 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground shadow">
                        {pitchName(open + fret)}
                      </span>
                    ) : (
                      <span className="relative z-10 size-5 rounded-full opacity-0 transition-opacity group-hover:bg-primary/30 group-hover:opacity-100" />
                    )}
                  </button>
                )
              })}
            </div>
          )
        })}
        <span />
        {FRETS.map((fret) => (
          <span
            key={fret}
            className="pt-1 text-center text-[10px] text-muted-foreground"
          >
            {MARKERS.has(fret) ? fret : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
