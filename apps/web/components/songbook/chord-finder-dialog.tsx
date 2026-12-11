'use client'

import {
  ChevronLeft,
  ChevronRight,
  Guitar,
  Piano,
  RotateCcw,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { spellChord } from '@/lib/songbook/chord-catalog'
import { guitarNotes, identifyChords } from '@/lib/songbook/chord-identify'
import { type GuitarShape, guitarShapes } from '@/lib/songbook/guitar-shapes'
import { chordTones, pitchName, songVoicings } from '@/lib/songbook/piano'

import { FretboardInput } from './fretboard-input'
import { PianoInput } from './piano-input'

type Instrument = 'guitar' | 'piano'

const MUTED_STRINGS: (number | null)[] = [null, null, null, null, null, null]

interface ChordFinderDialogProps {
  onClose: () => void
}

/** Place fingers on a guitar neck or press piano keys and see which chord
 * that is — or type a chord's name and see where it's played. */
export function ChordFinderDialog({ onClose }: ChordFinderDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [instrument, setInstrument] = useState<Instrument>('guitar')
  const [frets, setFrets] = useState(MUTED_STRINGS)
  const [keys, setKeys] = useState<number[]>([])
  const [typed, setTyped] = useState('')
  // The guitar shapes for the typed chord, and which one is shown.
  const [shapes, setShapes] = useState<GuitarShape[]>([])
  const [shapeIndex, setShapeIndex] = useState(0)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const notes =
    instrument === 'guitar'
      ? guitarNotes(frets)
      : keys.toSorted((a, b) => a - b)
  const matches = identifyChords(notes)
  const [best, ...others] = matches
  const pitches = [...new Set(notes.map((n) => n % 12))]

  const isUnknown = typed.trim() !== '' && !chordTones(spellChord(typed))

  /** Shows `text`'s chord on both instruments, if it names one. */
  const show = (text: string) => {
    setTyped(text)
    const name = spellChord(text)
    if (!chordTones(name)) return
    const found = guitarShapes(name)
    setShapes(found)
    setShapeIndex(0)
    setFrets(found[0] ?? MUTED_STRINGS)
    const voicing = songVoicings({ chords: [name], saved: {} }).get(name)
    setKeys(voicing?.notes ?? [])
  }

  const showShape = (index: number) => {
    setShapeIndex(index)
    setFrets(shapes[index] ?? MUTED_STRINGS)
  }

  /** Placing notes by hand: the typed chord no longer describes them. */
  const editByHand = () => {
    setTyped('')
    setShapes([])
  }

  const clear = () => {
    editByHand()
    if (instrument === 'guitar') setFrets(MUTED_STRINGS)
    else setKeys([])
  }

  return createPortal(
    <dialog
      ref={ref}
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself.
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-3xl rounded-xl border bg-background p-0 text-foreground shadow-xl"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Chord finder</h2>
          <div className="flex items-center gap-1">
            <div
              role="radiogroup"
              aria-label="Instrument"
              className="flex rounded-md border p-0.5"
            >
              {(
                [
                  { value: 'guitar', label: 'Guitar', icon: Guitar },
                  { value: 'piano', label: 'Piano', icon: Piano },
                ] as const
              ).map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={instrument === value}
                  onClick={() => setInstrument(value)}
                  className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-sm transition-colors ${
                    instrument === value
                      ? 'bg-muted font-medium text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Close"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <input
            value={typed}
            onChange={(e) => show(e.target.value)}
            placeholder="Type a chord to see it, e.g. Am7 or D/F#"
            aria-label="Chord name"
            aria-invalid={isUnknown}
            maxLength={20}
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm outline-none placeholder:font-sans focus:ring-2 focus:ring-primary/40"
          />
          {isUnknown ? (
            <p className="text-xs text-destructive">
              Not a chord we know — try C, Am7, Gsus4 or D/F#.
            </p>
          ) : null}
        </div>

        <div
          aria-live="polite"
          className={`flex min-h-20 flex-wrap justify-between gap-3 rounded-lg bg-muted/50 px-4 py-3 ${
            best ? 'items-end' : 'items-center'
          }`}
        >
          <div className="min-w-0">
            {best ? (
              <>
                <p className="font-mono text-4xl font-bold">{best.name}</p>
                <p className="text-xs text-muted-foreground">
                  {pitches.map(pitchName).join(' · ')}
                  {best.omitsFifth ? ' — no 5th' : ''}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                {notes.length === 0
                  ? instrument === 'guitar'
                    ? 'Tap the frets where your fingers go. Tap a string’s ✕ to play it open.'
                    : 'Tap the keys you’re holding down.'
                  : pitches.length < 2
                    ? `${pitches.map(pitchName).join(' · ')} — add another note.`
                    : `${pitches.map(pitchName).join(' · ')} — not a chord we know.`}
              </p>
            )}
          </div>
          {others.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-xs text-muted-foreground">Also</span>
              {others.slice(0, 4).map((match) => (
                <button
                  key={match.name}
                  type="button"
                  onClick={() => show(match.name)}
                  title={`Show ${match.name}`}
                  className="rounded border bg-background px-1.5 py-0.5 font-mono font-semibold hover:bg-muted"
                >
                  {match.name}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {instrument === 'guitar' ? (
          <FretboardInput
            frets={frets}
            onChange={(next) => {
              editByHand()
              setFrets(next)
            }}
          />
        ) : (
          <PianoInput
            notes={keys}
            onToggle={(note) => {
              editByHand()
              setKeys((prev) => {
                return prev.includes(note)
                  ? prev.filter((n) => n !== note)
                  : [...prev, note]
              })
            }}
            className="h-40 sm:h-48"
          />
        )}

        <div className="flex items-center justify-between gap-2">
          {instrument === 'guitar' && shapes.length > 1 ? (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <button
                type="button"
                onClick={() => showShape(shapeIndex - 1)}
                disabled={shapeIndex === 0}
                aria-label="Previous shape"
                className="rounded-md p-1 hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span>
                Shape {shapeIndex + 1} of {shapes.length}
              </span>
              <button
                type="button"
                onClick={() => showShape(shapeIndex + 1)}
                disabled={shapeIndex === shapes.length - 1}
                aria-label="Next shape"
                className="rounded-md p-1 hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={clear}
            disabled={notes.length === 0 && typed === ''}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
