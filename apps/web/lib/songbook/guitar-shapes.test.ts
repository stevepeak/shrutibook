import { describe, expect, test } from 'bun:test'

import { guitarNotes, identifyChords } from './chord-identify'
import { guitarShapes } from './guitar-shapes'

/** `x32010`: a shape as guitarists write it. */
function tab(name: string): string | undefined {
  return guitarShapes(name)[0]
    ?.map((fret) => (fret === null ? 'x' : String(fret)))
    .join('')
}

describe('guitarShapes', () => {
  test('the everyday open shapes come first', () => {
    expect(tab('C')).toBe('x32010')
    expect(tab('G')).toBe('320003')
    expect(tab('D')).toBe('xx0232')
    expect(tab('A')).toBe('x02220')
    expect(tab('E')).toBe('022100')
    expect(tab('Am')).toBe('x02210')
    expect(tab('Em')).toBe('022000')
    expect(tab('Dm')).toBe('xx0231')
  })

  test('barre chords where there is no open shape', () => {
    expect(tab('F')).toBe('133211')
    expect(tab('Bm')).toBe('x24432')
  })

  test('a slash chord has its bass lowest', () => {
    expect(tab('D/F#')).toBe('200232')
    expect(tab('G/B')).toBe('x20003')
  })

  test('every shape plays the chord it was asked for', () => {
    for (const name of ['C', 'F#m', 'Bb7', 'Ebmaj7', 'Asus4', 'C/E']) {
      for (const shape of guitarShapes(name)) {
        const names = identifyChords(guitarNotes(shape)).map((m) => m.name)
        expect(names).toContain(name)
      }
    }
  })

  test('nothing for a name that is not a chord', () => {
    expect(guitarShapes('N.C.')).toEqual([])
    expect(guitarShapes('Hello')).toEqual([])
  })
})
