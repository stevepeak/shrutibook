// Naming a chord from the notes being played: what the chord finder shows
// for keys pressed on a piano or fingers placed on a guitar neck.
//
// Every root and catalog quality is tried against the notes' pitch classes.
// A name fits when every note is one of its tones; it may leave out the 5th
// (guitar shapes often do), and the lowest note makes it a slash chord when
// it isn't the root. The simplest reading comes first: root in the bass,
// nothing left out, the everyday quality.

import { CHORD_ROOTS } from './chords'
import { QUALITY_INTERVALS } from './piano'

/** Standard guitar tuning, low E to high E, as MIDI notes. */
export const GUITAR_TUNING = [40, 45, 50, 55, 59, 64] as const

/** One way to name the notes. */
export type ChordMatch = {
  name: string
  /** The chord's 5th isn't played. */
  omitsFifth: boolean
}

const QUALITIES = Object.entries(QUALITY_INTERVALS)

/** The MIDI notes a guitar plays: per string (low E first), the fret held,
 * or null for a muted string. */
export function guitarNotes(frets: readonly (number | null)[]): number[] {
  const notes: number[] = []
  for (const [string, fret] of frets.entries()) {
    const open = GUITAR_TUNING[string]
    if (fret !== null && open !== undefined) notes.push(open + fret)
  }
  return notes
}

/** Every name for `notes` (MIDI, any order), best first; none for fewer
 * than two different pitches. */
export function identifyChords(notes: readonly number[]): ChordMatch[] {
  if (notes.length === 0) return []
  const bass = Math.min(...notes) % 12
  const pitches = new Set(notes.map((note) => note % 12))
  if (pitches.size < 2) return []

  const scored: (ChordMatch & { score: number })[] = []
  for (let root = 0; root < 12; root++) {
    if (!pitches.has(root)) continue
    for (const [rank, [quality, intervals]] of QUALITIES.entries()) {
      const tones = new Set(intervals.map((i) => (root + i) % 12))
      // A bass outside the chord is named after the slash, not in it.
      const isBassOutside = !tones.has(bass)
      const played = [...pitches].filter((p) => !(isBassOutside && p === bass))
      if (played.length < 2 || !played.every((p) => tones.has(p))) continue
      const missing = [...tones].filter((t) => !pitches.has(t))
      const fifth = (root + 7) % 12
      const omitsFifth = missing.length === 1 && missing[0] === fifth
      if (missing.length > 0 && !(omitsFifth && tones.size >= 3)) continue
      const slash = bass === root ? '' : `/${CHORD_ROOTS[bass]}`
      scored.push({
        name: `${CHORD_ROOTS[root]}${quality}${slash}`,
        omitsFifth,
        score:
          (omitsFifth ? 2 : 0) +
          (slash ? 1 : 0) +
          (isBassOutside ? 2 : 0) +
          rank * 0.01,
      })
    }
  }
  return scored
    .sort((a, b) => a.score - b.score)
    .map(({ name, omitsFifth }) => ({ name, omitsFifth }))
}
