import type { ReactElement } from 'react'

import { pitchName } from '@/lib/songbook/piano'

const BLACK_KEYS = new Set([1, 3, 6, 8, 10])
const WHITE_WIDTH = 16
const WHITE_HEIGHT = 56
const BLACK_WIDTH = 10
const BLACK_HEIGHT = 34

interface MiniPianoProps {
  /** The MIDI notes held, low to high. */
  notes: number[]
  label: string
}

/** A small keyboard from the C below the chord to the B above it, the
 * chord's keys lit and named. A picture, not an input. */
export function MiniPiano({ notes, label }: MiniPianoProps): ReactElement {
  const low = Math.floor(Math.min(...notes) / 12) * 12
  const high = Math.floor(Math.max(...notes) / 12) * 12 + 11
  let whiteIndex = 0
  const keys = Array.from({ length: high - low + 1 }, (_, i) => {
    const note = low + i
    const isBlack = BLACK_KEYS.has(note % 12)
    // A black key straddles the line after the white keys before it.
    const x = isBlack
      ? whiteIndex * WHITE_WIDTH - BLACK_WIDTH / 2
      : whiteIndex * WHITE_WIDTH
    if (!isBlack) whiteIndex++
    return { note, isBlack, x, isOn: notes.includes(note) }
  })
  const width = whiteIndex * WHITE_WIDTH + 1

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${WHITE_HEIGHT + 1}`}
      width={width}
      height={WHITE_HEIGHT + 1}
    >
      {keys
        .filter((key) => !key.isBlack)
        .map((key) => (
          <g key={key.note}>
            <rect
              x={key.x + 0.5}
              y={0.5}
              width={WHITE_WIDTH}
              height={WHITE_HEIGHT}
              rx={2}
              className={`stroke-stone-900 ${key.isOn ? 'fill-amber-400' : 'fill-stone-50'}`}
            />
            {key.isOn ? (
              <text
                x={key.x + WHITE_WIDTH / 2 + 0.5}
                y={WHITE_HEIGHT - 6}
                textAnchor="middle"
                className="fill-stone-900 text-[9px] font-semibold"
              >
                {pitchName(key.note)}
              </text>
            ) : null}
          </g>
        ))}
      {keys
        .filter((key) => key.isBlack)
        .map((key) => (
          <g key={key.note}>
            <rect
              x={key.x + 0.5}
              y={0.5}
              width={BLACK_WIDTH}
              height={BLACK_HEIGHT}
              rx={1.5}
              className={
                key.isOn
                  ? 'fill-amber-400 stroke-stone-900'
                  : 'fill-stone-900 stroke-stone-900'
              }
            />
            {key.isOn ? (
              <text
                x={key.x + BLACK_WIDTH / 2 + 0.5}
                y={BLACK_HEIGHT - 5}
                textAnchor="middle"
                className="fill-stone-900 text-[7px] font-semibold"
              >
                {pitchName(key.note)}
              </text>
            ) : null}
          </g>
        ))}
    </svg>
  )
}
