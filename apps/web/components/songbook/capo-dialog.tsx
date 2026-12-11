'use client'

import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  capoOptions,
  capoShape,
  MAX_CAPO,
  type ShapeDifficulty,
  transposeChord,
} from '@/lib/songbook/chords'

import { SlidingToggle } from './sliding-toggle'

const DIFFICULTY_CLASS: Record<ShapeDifficulty, string> = {
  easy: 'text-foreground',
  barre: 'text-amber-600 dark:text-amber-400',
  hard: 'text-destructive',
}

interface CapoDialogProps {
  chords: string[]
  /** The capo picked, highlighted in the list; `null` when none is. */
  capo: number | null
  suggested: number | null
  onPick: (capo: number) => void
  /** When given, the dialog can also move the capo keeping the guitar shapes
   * the same: the song's chords move with it, into a new key. */
  keepShapes?: {
    /** The capo the shapes are played at now (0 for none). */
    capo: number
    /** The song's key now, if known. */
    songKey: string | null
    onPick: (capo: number) => void
  }
  onClose: () => void
}

type Keep = 'key' | 'shapes'

/** Every capo position side by side, with its shapes, to pick one from. */
export function CapoDialog({
  chords,
  capo,
  suggested,
  onPick,
  keepShapes,
  onClose,
}: CapoDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [keep, setKeep] = useState<Keep>('key')

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return createPortal(
    <dialog
      ref={ref}
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself.
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close()
      }}
      className="m-auto w-full max-w-2xl rounded-xl border bg-background p-0 text-foreground shadow-xl"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Capo position</h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {keepShapes ? (
          <div className="flex flex-col gap-1.5">
            <SlidingToggle<Keep>
              label="Keep the"
              options={[
                { value: 'key', label: 'Key' },
                { value: 'shapes', label: 'Shapes' },
              ]}
              value={keep}
              onChange={setKeep}
            />
            <p className="text-xs text-muted-foreground">
              {keep === 'key'
                ? 'The song stays in its key; the shapes you play change.'
                : 'Play the same shapes with the capo on another fret; the key moves with it. Below each shape is the chord it sounds as, for piano.'}
            </p>
          </div>
        ) : null}

        {keepShapes && keep === 'shapes' ? (
          <KeepShapesList
            chords={chords}
            {...keepShapes}
            onPick={(fret) => {
              keepShapes.onPick(fret)
              ref.current?.close()
            }}
          />
        ) : (
          <div className="max-h-[60vh] overflow-auto p-px">
            <div
              role="radiogroup"
              aria-label="Capo position"
              className="grid gap-1 font-mono text-sm"
              style={{
                gridTemplateColumns: `max-content repeat(${chords.length}, max-content) 1fr`,
              }}
            >
              {capoOptions({ chords }).map((option) => {
                const isPicked = option.capo === capo
                return (
                  <button
                    key={option.capo}
                    type="button"
                    role="radio"
                    aria-checked={isPicked}
                    onClick={() => {
                      onPick(option.capo)
                      ref.current?.close()
                    }}
                    className={`col-span-full grid grid-cols-subgrid items-center gap-x-4 rounded-md px-3 py-1.5 text-left transition-colors ${
                      isPicked
                        ? 'bg-primary/10 ring-1 ring-primary'
                        : 'hover:bg-muted'
                    }`}
                  >
                    <span className="text-xs text-muted-foreground">
                      {option.capo === 0 ? 'No capo' : `Capo ${option.capo}`}
                    </span>
                    {option.shapes.map((shape, i) => (
                      <span
                        key={chords[i]}
                        className={`font-bold ${DIFFICULTY_CLASS[shape.difficulty]}`}
                      >
                        {shape.name}
                      </span>
                    ))}
                    <span className="justify-self-end text-xs text-muted-foreground">
                      {option.capo === suggested ? 'Suggested' : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {keepShapes && keep === 'shapes' ? null : (
          <p className="text-xs text-muted-foreground">
            <span className={DIFFICULTY_CLASS.easy}>Open shape</span> ·{' '}
            <span className={DIFFICULTY_CLASS.barre}>Barre</span> ·{' '}
            <span className={DIFFICULTY_CLASS.hard}>Hard</span>
          </p>
        )}
      </div>
    </dialog>,
    document.body,
  )
}

/** The capo positions for the shapes played now, each with the chords (and
 * key) the song would sound in. */
function KeepShapesList({
  chords,
  capo,
  songKey,
  onPick,
}: {
  chords: string[]
  capo: number
  songKey: string | null
  onPick: (capo: number) => void
}) {
  const shapes = chords.map((name) => capoShape({ name, capo }))
  const frets = Array.from({ length: MAX_CAPO + 1 }, (_, fret) => fret)
  return (
    <div className="flex flex-col gap-2">
      <div className="max-h-[60vh] overflow-auto p-px">
        <div
          role="radiogroup"
          aria-label="Move the capo, keeping the shapes"
          className="grid gap-1 font-mono text-sm"
          style={{
            gridTemplateColumns: `max-content repeat(${chords.length}, max-content) 1fr`,
          }}
        >
          {frets.map((fret) => {
            const semitones = fret - capo
            const isPicked = fret === capo
            return (
              <button
                key={fret}
                type="button"
                role="radio"
                aria-checked={isPicked}
                onClick={() => onPick(fret)}
                className={`col-span-full grid grid-cols-subgrid items-baseline gap-x-4 rounded-md px-3 py-1.5 text-left transition-colors ${
                  isPicked
                    ? 'bg-primary/10 ring-1 ring-primary'
                    : 'hover:bg-muted'
                }`}
              >
                <span className="font-bold">
                  {fret === 0 ? 'No capo' : `Capo ${fret}`}
                </span>
                {chords.map((name, i) => (
                  <span key={name} className="flex flex-col">
                    <span className="font-bold text-chord">{shapes[i]}</span>
                    <span className="text-xs text-muted-foreground">
                      {transposeChord({ name, semitones })}
                    </span>
                  </span>
                ))}
                <span className="flex flex-col items-end justify-self-end">
                  {songKey ? (
                    <span className="font-bold">
                      Key {transposeChord({ name: songKey, semitones })}
                    </span>
                  ) : null}
                  {isPicked ? (
                    <span className="text-xs text-muted-foreground">Now</span>
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
