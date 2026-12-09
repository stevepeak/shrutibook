import type { PlayInstrument } from '@app/db'
import { Guitar, type LucideIcon, Piano } from 'lucide-react'

/** How each instrument a play is logged on shows, in picker order. */
export const PLAY_INSTRUMENT_INFO: Record<
  PlayInstrument,
  { readonly label: string; readonly title: string; readonly icon: LucideIcon }
> = {
  guitar: { label: 'Guitar', title: 'Guitar', icon: Guitar },
  piano: { label: 'Piano', title: 'Piano or harmonium', icon: Piano },
}

export const PLAY_INSTRUMENT_IDS = [
  'guitar',
  'piano',
] as const satisfies readonly PlayInstrument[]

const STORE_KEY = 'play-instrument'

/** The instrument you last logged a play on, on this device. */
export function readPlayInstrument(): PlayInstrument {
  try {
    const stored = window.localStorage.getItem(STORE_KEY)
    return PLAY_INSTRUMENT_IDS.find((id) => id === stored) ?? 'guitar'
  } catch {
    // No window (server render) or a blocked store.
    return 'guitar'
  }
}

export function writePlayInstrument(args: {
  instrument: PlayInstrument
}): void {
  try {
    window.localStorage.setItem(STORE_KEY, args.instrument)
  } catch {
    // A blocked store only means guitar is picked next visit.
  }
}
