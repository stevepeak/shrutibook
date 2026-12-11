// Where to put your fingers on a guitar for a named chord: what the chord
// finder shows when you type a chord name.
//
// Every shape within four frets of each position up the neck is tried (open
// strings always allowed). A shape plays every chord tone (the 5th may be
// left out of a 4-note chord), has the root (or slash bass) lowest, mutes only
// low strings, and needs at most four fingers, a barre counting as one. The
// easiest come first: more strings, lower on the neck, fewer fingers.

import { GUITAR_TUNING, guitarNotes } from './chord-identify'
import { chordTones } from './piano'

/** Per string, low E first: the fret held (0 = open), or null = muted. */
export type GuitarShape = (number | null)[]

const SPAN = 3
const HIGHEST_POSITION = 10
const MAX_SHAPES = 8

/** Playable shapes for `name`, easiest first; none for an unknown chord. */
export function guitarShapes(name: string): GuitarShape[] {
  const tones = chordTones(name)
  if (!tones) return []
  const bass =
    tones.bassOptions.length === 1 ? tones.bassOptions[0] : tones.root
  const fifth = (tones.root + 7) % 12
  const required = tones.pitches.filter((p) => {
    return !(tones.pitches.length >= 4 && p === fifth && p !== bass)
  })

  const found = new Map<string, { shape: GuitarShape; score: number }>()
  for (let position = 1; position <= HIGHEST_POSITION; position++) {
    const options = GUITAR_TUNING.map((open) => {
      const frets: (number | null)[] = [null]
      for (const fret of [0, ...range(position, position + SPAN)]) {
        if (tones.pitches.includes((open + fret) % 12)) frets.push(fret)
      }
      return frets
    })
    for (const shape of combinations(options)) {
      const score = scoreShape({ shape, bass, required })
      const key = shape.join(',')
      if (score !== null && !found.has(key)) found.set(key, { shape, score })
    }
  }
  return [...found.values()]
    .sort((a, b) => a.score - b.score)
    .slice(0, MAX_SHAPES)
    .map(({ shape }) => shape)
}

/** How hard `shape` is (lower is easier), or null when it isn't playable
 * or isn't the chord. */
function scoreShape(args: {
  shape: GuitarShape
  bass: number | undefined
  required: number[]
}): number | null {
  const { shape } = args
  const muted = shape.findIndex((fret) => fret !== null)
  if (muted === -1 || muted > 2) return null
  // Only the low strings may be muted.
  if (shape.slice(muted).includes(null)) return null
  const notes = guitarNotes(shape)
  if (Math.min(...notes) % 12 !== args.bass) return null
  const pitches = new Set(notes.map((n) => n % 12))
  if (!args.required.every((p) => pitches.has(p))) return null

  const fretted = shape.filter((fret): fret is number => !!fret)
  const lowest = fretted.length > 0 ? Math.min(...fretted) : 0
  const highest = fretted.length > 0 ? Math.max(...fretted) : 0
  if (highest - lowest > SPAN) return null
  // Strings at the lowest fret can share one finger, as a barre — unless an
  // open string between them would be pressed too.
  const first = shape.indexOf(lowest)
  const last = shape.lastIndexOf(lowest)
  const isBarre = first !== last && !shape.slice(first, last).includes(0)
  const atLowest = shape.filter((fret) => fret === lowest).length
  const fingers = isBarre ? fretted.length - atLowest + 1 : fretted.length
  if (fingers > 4) return null
  // Open strings ring awkwardly against a hand stretched up the neck.
  const opens = shape.filter((fret) => fret === 0).length
  const stretch = highest >= 4 ? opens : 0
  return muted + lowest * 0.6 + fingers * 0.4 + (highest - lowest) + stretch
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

/** Every way to pick one option per string. */
function combinations(options: (number | null)[][]): GuitarShape[] {
  return options.reduce<GuitarShape[]>(
    (shapes, choices) => {
      return shapes.flatMap((shape) => choices.map((c) => [...shape, c]))
    },
    [[]],
  )
}
