import { describe, expect, test } from 'bun:test'

import { guitarNotes, identifyChords } from './chord-identify'

const names = (notes: number[]) => identifyChords(notes).map((m) => m.name)

describe('identifyChords', () => {
  test('names a root-position triad first', () => {
    expect(names([60, 64, 67])[0]).toBe('C')
    expect(names([57, 60, 64])[0]).toBe('Am')
  })

  test('an inversion is a slash chord', () => {
    expect(names([64, 67, 72])[0]).toBe('C/E')
  })

  test('the bass decides between readings of the same notes', () => {
    expect(names([60, 64, 67, 69])[0]).toBe('C6')
    expect(names([60, 64, 67, 69])).toContain('Am7/C')
    expect(names([57, 60, 64, 67])[0]).toBe('Am7')
  })

  test('a missing 5th still names the chord, marked', () => {
    expect(identifyChords([60, 64, 70])[0]).toEqual({
      name: 'C7',
      omitsFifth: true,
    })
  })

  test('a bass outside the chord goes after the slash', () => {
    expect(names([54, 60, 64, 67])[0]).toBe('C/F#')
    // A bass that is a chord tone is named in the chord: Gmaj7, not G.
    expect(names([54, 62, 67, 71])[0]).toBe('Gmaj7/F#')
  })

  test('two notes a 5th apart are a power chord', () => {
    expect(names([40, 47, 52])[0]).toBe('E5')
  })

  test('nothing for a single pitch, or notes no chord holds', () => {
    expect(names([60, 72])).toEqual([])
    expect(names([60, 61, 62])).toEqual([])
  })
})

describe('guitarNotes', () => {
  test('open strings and frets in standard tuning; null is muted', () => {
    // x32010: C major.
    expect(guitarNotes([null, 3, 2, 0, 1, 0])).toEqual([48, 52, 55, 60, 64])
    expect(names(guitarNotes([null, 3, 2, 0, 1, 0]))[0]).toBe('C')
    // 320003: G major.
    expect(names(guitarNotes([3, 2, 0, 0, 0, 3]))[0]).toBe('G')
    // xx0232: D major.
    expect(names(guitarNotes([null, null, 0, 2, 3, 2]))[0]).toBe('D')
  })
})
