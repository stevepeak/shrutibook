import type { ReactElement } from 'react'

import type { GuitarShape } from '@/lib/songbook/guitar-shapes'

const STRING_GAP = 16
const FRET_GAP = 20
const ROWS = 4
const LEFT = 22
const TOP = 18
const WIDTH = LEFT + STRING_GAP * 5 + 12
const HEIGHT = TOP + FRET_GAP * ROWS + 6

interface GuitarChordDiagramProps {
  shape: GuitarShape
  label: string
}

/** A chord box: the six strings upright (low E on the left), the frets
 * across, a dot where each finger goes, ✕ over a muted string and ○ over an
 * open one. Up the neck, the first fret shown is numbered. */
export function GuitarChordDiagram({
  shape,
  label,
}: GuitarChordDiagramProps): ReactElement {
  const fretted = shape.filter((fret): fret is number => !!fret)
  const highest = Math.max(0, ...fretted)
  const base = highest <= ROWS ? 1 : Math.min(...fretted)
  const x = (string: number) => LEFT + string * STRING_GAP

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      className="text-foreground"
    >
      {/* The nut, or the fret number up the neck. */}
      {base === 1 ? (
        <rect
          x={x(0) - 1}
          y={TOP - 3}
          width={STRING_GAP * 5 + 2}
          height={4}
          className="fill-current"
        />
      ) : (
        <text
          x={LEFT - 8}
          y={TOP + FRET_GAP / 2 + 4}
          textAnchor="end"
          className="fill-muted-foreground text-[11px] font-semibold"
        >
          {base}fr
        </text>
      )}
      {Array.from({ length: ROWS + 1 }, (_, row) => (
        <line
          key={`fret-${row}`}
          x1={x(0)}
          x2={x(5)}
          y1={TOP + row * FRET_GAP}
          y2={TOP + row * FRET_GAP}
          className="stroke-muted-foreground/60"
        />
      ))}
      {shape.map((_, string) => (
        <line
          key={`string-${string}`}
          x1={x(string)}
          x2={x(string)}
          y1={TOP}
          y2={TOP + ROWS * FRET_GAP}
          className="stroke-muted-foreground"
          strokeWidth={1 + (5 - string) * 0.25}
        />
      ))}
      {shape.map((fret, string) => {
        if (fret === null || fret === 0) {
          return (
            <text
              key={`mark-${string}`}
              x={x(string)}
              y={TOP - 7}
              textAnchor="middle"
              className={`text-[11px] ${
                fret === null ? 'fill-muted-foreground' : 'fill-current'
              }`}
            >
              {fret === null ? '✕' : '○'}
            </text>
          )
        }
        return (
          <circle
            key={`dot-${string}`}
            cx={x(string)}
            cy={TOP + (fret - base + 0.5) * FRET_GAP}
            r={6}
            className="fill-chord"
          />
        )
      })}
    </svg>
  )
}
