import { Guitar, KeyboardMusic } from 'lucide-react'
import type { ReactElement } from 'react'

import { capoShape } from '@/lib/songbook/chords'
import { guitarShapes } from '@/lib/songbook/guitar-shapes'
import {
  noteName,
  type PianoVoicings,
  pitchName,
  songVoicings,
} from '@/lib/songbook/piano'

import { GuitarChordDiagram } from './guitar-chord-diagram'
import { MiniPiano } from './mini-piano'

interface ChordHowToProps {
  /** The chord as it sounds. */
  name: string
  /** The guitar plays the shape for this capo; 0 for none. */
  capo: number
  /** The song's piano voicings; the rest are suggested. */
  voicings?: PianoVoicings
}

/** How to play a chord: its guitar shape (for the capo) beside its keys on
 * the piano (as it sounds). */
export function ChordHowTo({
  name,
  capo,
  voicings = {},
}: ChordHowToProps): ReactElement {
  const shapeName = capoShape({ name, capo })
  const shape = guitarShapes(shapeName)[0]
  const notes = songVoicings({ chords: [name], saved: voicings }).get(
    name,
  )?.notes

  return (
    <div className="flex items-start gap-4">
      {shape ? (
        <div className="flex flex-col items-center gap-1">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Guitar className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono font-bold text-foreground">
              {shapeName}
            </span>
            {capo > 0 ? `capo ${capo}` : null}
          </span>
          <GuitarChordDiagram
            shape={shape}
            label={`${shapeName} on guitar${capo > 0 ? ` with capo ${capo}` : ''}`}
          />
        </div>
      ) : null}
      {notes && notes.length > 0 ? (
        <div className="flex flex-col items-center gap-1">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <KeyboardMusic className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono font-bold text-foreground">{name}</span>
          </span>
          <MiniPiano
            notes={notes}
            label={`${name} on piano: ${notes.map(noteName).join(', ')}`}
          />
          <span className="text-[11px] text-muted-foreground">
            {notes.map(pitchName).join(' · ')}
          </span>
        </div>
      ) : null}
    </div>
  )
}
