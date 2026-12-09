'use client'

import { useState } from 'react'

import { EmptyState, LoadingState } from '@/components/states'
import { useAssistantRevision } from '@/lib/assistant-edits'
import { trpc } from '@/lib/trpc'
import { useIsPhone } from '@/lib/use-is-phone'

import { SongForm } from './song-form'
import { SongImportBanner } from './song-import-banner'
import { readSongMode, type SongMode, writeSongMode } from './song-mode-button'
import { SongNav } from './song-nav'
import { SongReadView } from './song-read-view'

interface EditSongProps {
  songId: string
}

/** The song page: loads a song, then shows it read-only to play along with,
 * or as its editable form. Phones start read-only, so scrolling can't drag a
 * chord; bigger screens start editing. Switching holds for the tab. */
export function EditSong({ songId }: EditSongProps) {
  const song = trpc.songs.get.useQuery(
    { id: songId },
    {
      retry: false,
      // A YouTube import fills the song in from a 007 run; watch it land.
      refetchInterval: (query) => {
        return query.state.data?.importStatus === 'running' ? 3_000 : false
      },
    },
  )
  // The form keeps its own copy of the song, so after the chat assistant
  // answers (and maybe edited it), remount it on the refetched data.
  const revision = useAssistantRevision()
  const isPhone = useIsPhone()
  // `null` until switched: follows the screen, which is only known once
  // hydrated. Once switched it holds through navigation in this tab.
  const [chosenMode, setChosenMode] = useState<SongMode | null>(readSongMode)
  const chooseMode = (next: SongMode) => {
    setChosenMode(next)
    writeSongMode({ mode: next })
  }
  const mode = chosenMode ?? (isPhone ? 'read' : 'edit')

  if (song.isLoading) return <LoadingState variant="block" />
  if (!song.data) return <EmptyState title="Song not found" />
  const { importStatus, importRunId, updatedAt } = song.data
  const banner = importStatus && (
    <SongImportBanner
      songId={songId}
      status={importStatus}
      runId={importRunId}
    />
  )
  if (mode === 'read') {
    return (
      <>
        {banner}
        <SongReadView
          songId={songId}
          song={song.data}
          onModeChange={chooseMode}
        />
      </>
    )
  }
  return (
    <>
      {banner}
      <SongForm
        // While importing, remount on each save the assistant makes.
        key={importStatus === 'running' ? `import-${updatedAt}` : revision}
        songId={songId}
        initial={song.data}
        onModeChange={chooseMode}
      />
      <SongNav songId={songId} />
    </>
  )
}
