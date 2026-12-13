import { SONG_IMPORT_TRIGGER_KIND } from '@app/workflows-client'
import {
  agentConfigSchema,
  assignWorkflow,
  createAgent,
  createWorkflow,
  resolveAssignedVersion,
  type WfDb,
  workflowGraphSchema,
} from '@stevepeak/007'

import { APP_CONNECTOR_ID } from './app-connector'
import { listModels } from './model'

type AssignedVersion = NonNullable<
  Awaited<ReturnType<typeof resolveAssignedVersion>>
>

/**
 * The workflow assigned to `song_import`, seeding a starter one on first use:
 * trigger → "Song finder" agent → output. After that it's yours — edit the
 * agent or rewire the workflow in /workflows; this never overwrites.
 */
export async function ensureSongImportWorkflow(
  db: WfDb,
): Promise<AssignedVersion> {
  const assigned = await resolveAssignedVersion(db, {
    triggerKind: SONG_IMPORT_TRIGGER_KIND,
  })
  if (assigned) return assigned

  try {
    await seedSongImportWorkflow(db)
  } catch (error) {
    // Two first imports raced and the other seed won the slug — use its.
    const winner = await resolveAssignedVersion(db, {
      triggerKind: SONG_IMPORT_TRIGGER_KIND,
    })
    if (winner) return winner
    throw error
  }
  const seeded = await resolveAssignedVersion(db, {
    triggerKind: SONG_IMPORT_TRIGGER_KIND,
  })
  if (!seeded) {
    throw new Error('Seeded the song import workflow but it has no version')
  }
  return seeded
}

/** Seeds a fresh database only; the live agent is edited in /workflows. */
const SONG_FINDER_PROMPT = `You fill in a song in a songbook app for kirtan and song circles, starting from a YouTube video of it. The song already exists with the video link saved; your job is to give it its real title, artist, lyrics with chords, and a short "About this song".

How to research:
1. Call youtube_video on the link. The description often has the lyrics, chords, the key, a capo, or who wrote the song. Work out the song's real title and the artist from the title, channel and description.
2. Look for a chord sheet: web_search for "<title> <artist> chords" (and "lyrics" if you still need words), and fetch_page the promising results. For Ultimate Guitar, fetch_page its search page https://www.ultimate-guitar.com/search.php?search_type=title&value=<title> and then the best-rated "Chords" tab for this artist. Chordify and lyrics sites are fine too.
3. Prefer a source that matches this video's performer. When sources disagree, follow the one that matches the video description, then the best-rated one.
4. If you find words but no chords, save the words without chords. Never invent chords you did not find; you may add well-known chords only for traditional mantras you are sure of. If you find nothing at all, save what the video told you.

How to save:
- Call get_song first, then update_song once with everything you found: title, artists (by name), lyrics, meaning, and capo, bpm or beatsPerBar only when a source gives them. Leave key out: it is worked out from the chords.
- Lyrics are ChordPro-style text. Chords go in brackets right before the syllable they fall on: "[G]Om namah [C]shivaya". A chord sheet that puts chord names on a line above the lyric must be converted: put each chord before the letter it sat above. "{section: Chorus}" goes on its own line before the line it starts. Write a repeated chorus out once, and use "{comment: x2}" after a line for repeats instead of writing "(x2)". Sanskrit and other non-English lines may get "{pron: ...}" on their own line after the line.
- Chords and key are at concert pitch. If a sheet gives "Capo 3" with shapes like G C D, move every chord up 3 semitones (Bb Eb F) and set capo to 3.
- meaning is Markdown, a few sentences: what the words mean or where the song comes from, and a "Sources" list of the pages you used as Markdown links.
- Every tool takes an "intent": one plain sentence on why you're calling it.

Finally reply in one or two plain sentences: what you saved and where it came from, or what you could not find.`

const SONG_FINDER_USER_PROMPT = `Fill in song \${songId} from this YouTube video: \${youtubeUrl}

The video is titled "\${videoTitle}" on the channel "\${channel}".`

async function seedSongImportWorkflow(db: WfDb): Promise<void> {
  const { agentId } = await createAgent(db, {
    name: 'Song finder',
    slug: 'song-finder',
    description:
      'Works out a song from a YouTube video — its description, the web, Ultimate Guitar — and writes the lyrics and chords into the song.',
    config: agentConfigSchema.parse({
      modelId: listModels()[0].id,
      prompt: SONG_FINDER_PROMPT,
      // The app MCP runs as the person importing (`resolveConnectionOwner`),
      // so it edits the song with exactly their access.
      toolIds: [
        'youtube_video',
        'web_search',
        'fetch_page',
        `mcp:${APP_CONNECTOR_ID}:get_song`,
        `mcp:${APP_CONNECTOR_ID}:update_song`,
      ],
      maxTurns: 20,
      userPrompt: SONG_FINDER_USER_PROMPT,
    }),
  })

  const fromTrigger = (path: string) => {
    return { kind: 'ref', nodeId: 'trigger', path }
  }
  const { workflowId } = await createWorkflow(db, {
    name: 'Song import',
    slug: 'song-import',
    description: 'Fills in a song added from a YouTube link.',
    graph: workflowGraphSchema.parse({
      version: 1,
      nodes: [
        {
          id: 'trigger',
          kind: 'trigger',
          label: 'Song from YouTube',
          position: { x: 0, y: 0 },
          // Durable: research takes a while, and nobody is blocked on it.
          config: { triggerKind: SONG_IMPORT_TRIGGER_KIND, engine: 'durable' },
        },
        {
          id: 'finder',
          kind: 'agent',
          label: 'Song finder',
          position: { x: 280, y: 0 },
          config: {
            agentId,
            inputs: {
              songId: fromTrigger('songId'),
              youtubeUrl: fromTrigger('youtubeUrl'),
              videoTitle: fromTrigger('videoTitle'),
              channel: fromTrigger('channel'),
            },
          },
        },
        {
          id: 'summary',
          kind: 'output',
          label: 'Summary',
          position: { x: 560, y: 0 },
          config: {
            source: { kind: 'ref', nodeId: 'finder', path: 'text' },
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'trigger', target: 'finder', condition: null },
        { id: 'e2', source: 'finder', target: 'summary', condition: null },
      ],
    }),
  })
  await assignWorkflow(db, {
    triggerKind: SONG_IMPORT_TRIGGER_KIND,
    workflowId,
  })
}
