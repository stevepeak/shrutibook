import { KEYBOARD, noteName, pitchName } from '@/lib/songbook/piano'

const BLACK_KEYS = new Set([1, 3, 6, 8, 10])
const KEYS = Array.from(
  { length: KEYBOARD.high - KEYBOARD.low + 1 },
  (_, i) => KEYBOARD.low + i,
)
const WHITE_COUNT = KEYS.filter((note) => !BLACK_KEYS.has(note % 12)).length

interface PianoInputProps {
  /** The MIDI notes pressed. */
  notes: readonly number[]
  onToggle: (note: number) => void
  className?: string
}

/** Two octaves of piano (C3–C5) to press keys on: tap a key to add it to
 * the chord, again to lift it. */
export function PianoInput({
  notes,
  onToggle,
  className = '',
}: PianoInputProps) {
  let whiteIndex = 0
  const keys = KEYS.map((note) => {
    const isBlack = BLACK_KEYS.has(note % 12)
    // A black key sits on the line after the white keys before it.
    const left = (whiteIndex / WHITE_COUNT) * 100
    if (!isBlack) whiteIndex++
    return { note, isBlack, left, isOn: notes.includes(note) }
  })

  const key = (args: { note: number; isOn: boolean }) => ({
    type: 'button' as const,
    onClick: () => onToggle(args.note),
    'aria-label': noteName(args.note),
    'aria-pressed': args.isOn,
  })

  return (
    <div className={`relative select-none ${className}`}>
      {keys
        .filter((k) => !k.isBlack)
        .map((k) => (
          <button
            key={k.note}
            {...key(k)}
            style={{ left: `${k.left}%`, width: `${100 / WHITE_COUNT}%` }}
            className={`absolute inset-y-0 flex items-end justify-center rounded-b-md border border-t-0 border-stone-900 pb-2 text-[10px] font-semibold transition-colors sm:text-xs ${
              k.isOn
                ? 'bg-primary text-primary-foreground'
                : 'bg-stone-50 text-stone-500 hover:bg-stone-200'
            }`}
          >
            {k.isOn
              ? pitchName(k.note)
              : k.note % 12 === 0
                ? noteName(k.note)
                : ''}
          </button>
        ))}
      {keys
        .filter((k) => k.isBlack)
        .map((k) => (
          <button
            key={k.note}
            {...key(k)}
            style={{
              left: `${k.left}%`,
              width: `${(100 / WHITE_COUNT) * 0.62}%`,
            }}
            className={`absolute top-0 z-10 flex h-[60%] -translate-x-1/2 items-end justify-center rounded-b-md pb-1.5 text-[10px] font-semibold transition-colors ${
              k.isOn
                ? 'bg-primary text-primary-foreground ring-2 ring-stone-900'
                : 'bg-stone-900 shadow-[inset_0_-5px_0_#44403c] hover:bg-stone-700'
            }`}
          >
            {k.isOn ? pitchName(k.note) : ''}
          </button>
        ))}
    </div>
  )
}
