import { youtubeVideoId } from '@app/workflows-client'
import type { ToolRegistryEntry } from '@stevepeak/007'
import { tool } from 'ai'
import { z } from 'zod'

import type { HostDeps } from '../deps'

// Tools the song-import agent uses to find a song's lyrics and chords: the
// YouTube video itself, a web search, and reading a page it found.
//
// TODO: work chords out from the audio itself. A Worker can't download
// YouTube audio (no yt-dlp, datacenter IPs are blocked), so that needs its own
// service — e.g. a Cloudflare Container running yt-dlp + a chord-recognition
// model — exposed here as another tool.

/** Pages are cut to this many characters, to keep the agent's context small. */
const MAX_PAGE_CHARS = 30_000

/** A desktop browser's headers; some sites serve bots an empty shell. */
const BROWSER_HEADERS = {
  'user-agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'accept-language': 'en-US,en;q=0.9',
}

function truncate(args: { text: string }): string {
  return args.text.length > MAX_PAGE_CHARS
    ? `${args.text.slice(0, MAX_PAGE_CHARS)}\n…(cut)`
    : args.text
}

// ── youtube_video ────────────────────────────────────────────────────────────

const youtubeInputSchema = z.object({
  url: z.string().describe('The YouTube link.'),
})

const youtubeOutputSchema = z.object({
  videoId: z.string(),
  title: z.string().nullable(),
  channel: z.string().nullable(),
  description: z
    .string()
    .nullable()
    .describe('Often holds the lyrics, chords or the song’s origin.'),
  durationSeconds: z.number().nullable(),
  keywords: z.array(z.string()),
})
type YoutubeOutput = z.infer<typeof youtubeOutputSchema>

/** The slice of the watch page's `ytInitialPlayerResponse` we read. */
const playerResponseSchema = z.object({
  videoDetails: z
    .object({
      title: z.string().optional(),
      author: z.string().optional(),
      shortDescription: z.string().optional(),
      lengthSeconds: z.string().optional(),
      keywords: z.array(z.string()).optional(),
    })
    .optional(),
})

/** The JSON object that starts at `start` in `text`, by brace matching. */
function jsonObjectAt(args: { text: string; start: number }): string | null {
  let depth = 0
  let inString = false
  for (let i = args.start; i < args.text.length; i++) {
    const ch = args.text[i]
    if (inString) {
      if (ch === '\\') i++
      else if (ch === '"') inString = false
    } else if (ch === '"') inString = true
    else if (ch === '{') depth++
    else if (ch === '}' && --depth === 0) {
      return args.text.slice(args.start, i + 1)
    }
  }
  return null
}

async function youtubeVideo(args: { url: string }): Promise<YoutubeOutput> {
  const videoId = youtubeVideoId({ url: args.url })
  if (!videoId) throw new Error(`Not a YouTube video link: ${args.url}`)
  const res = await fetch(
    `https://www.youtube.com/watch?v=${videoId}&hl=en&has_verified=1`,
    // CONSENT skips the EU cookie wall, which has no video details.
    { headers: { ...BROWSER_HEADERS, cookie: 'CONSENT=YES+1' } },
  )
  if (!res.ok) throw new Error(`YouTube returned ${res.status}`)
  const html = await res.text()
  const marker = html.indexOf('ytInitialPlayerResponse = {')
  const json =
    marker === -1
      ? null
      : jsonObjectAt({ text: html, start: html.indexOf('{', marker) })
  const parsed = json
    ? playerResponseSchema.safeParse(JSON.parse(json))
    : undefined
  const details = parsed?.success ? parsed.data.videoDetails : undefined
  const seconds = Number(details?.lengthSeconds)
  return {
    videoId,
    title: details?.title ?? null,
    channel: details?.author ?? null,
    description: details?.shortDescription || null,
    durationSeconds: Number.isFinite(seconds) ? seconds : null,
    keywords: details?.keywords ?? [],
  }
}

// ── web_search ───────────────────────────────────────────────────────────────

/** The model that runs OpenRouter's `web` plugin and summarizes what it found. */
const SEARCH_MODEL = 'anthropic/claude-haiku-5.5'

const searchInputSchema = z.object({
  query: z
    .string()
    .describe(
      'What to look for, e.g. "Om Namah Shivaya Krishna Das chords lyrics".',
    ),
})

const searchOutputSchema = z.object({
  answer: z.string().describe('What the search found, summarized.'),
  sources: z.array(
    z.object({
      url: z.string(),
      title: z.string().nullable(),
      snippet: z.string().nullable(),
    }),
  ),
})
type SearchOutput = z.infer<typeof searchOutputSchema>

const openRouterSearchSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullish(),
          annotations: z
            .array(
              z.object({
                type: z.string(),
                url_citation: z
                  .object({
                    url: z.string(),
                    title: z.string().nullish(),
                    content: z.string().nullish(),
                  })
                  .optional(),
              }),
            )
            .nullish(),
        }),
      }),
    )
    .min(1),
})

async function webSearch(args: {
  query: string
  apiKey: string | undefined
}): Promise<SearchOutput> {
  if (!args.apiKey) {
    throw new Error('OPENROUTER_API_KEY is not set — web_search needs it.')
  }
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${args.apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: SEARCH_MODEL,
      plugins: [{ id: 'web', max_results: 6 }],
      messages: [
        {
          role: 'user',
          content: `Search the web for: ${args.query}\n\nSay what you found and quote any lyrics or chords you find word for word.`,
        },
      ],
    }),
  })
  if (!res.ok) {
    throw new Error(
      `OpenRouter search failed: ${res.status} ${await res.text()}`,
    )
  }
  const [choice] = openRouterSearchSchema.parse(await res.json()).choices
  return {
    answer: choice.message.content ?? '',
    sources: (choice.message.annotations ?? []).flatMap((a) => {
      return a.url_citation
        ? [
            {
              url: a.url_citation.url,
              title: a.url_citation.title ?? null,
              snippet: a.url_citation.content ?? null,
            },
          ]
        : []
    }),
  }
}

// ── fetch_page ───────────────────────────────────────────────────────────────

const fetchInputSchema = z.object({
  url: z.string().describe('An http(s) link from a search result.'),
})

const fetchOutputSchema = z.object({
  url: z.string(),
  content: z.string().describe('The page as Markdown or plain text.'),
})
type FetchOutput = z.infer<typeof fetchOutputSchema>

/** Ultimate Guitar keeps a page's data as JSON in `.js-store[data-content]`. */
const ugStoreSchema = z.object({
  store: z.object({
    page: z.object({
      data: z.object({
        tab: z
          .object({ song_name: z.string(), artist_name: z.string() })
          .partial()
          .optional(),
        tab_view: z
          .object({ wiki_tab: z.object({ content: z.string() }) })
          .optional(),
        results: z
          .array(
            z
              .object({
                song_name: z.string(),
                artist_name: z.string(),
                type: z.string(),
                rating: z.number(),
                votes: z.number(),
                tab_url: z.string(),
              })
              .partial(),
          )
          .optional(),
      }),
    }),
  }),
})

function decodeHtmlEntities(args: { text: string }): string {
  return args.text
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

/** An Ultimate Guitar tab or search page as text, or `null` if it isn't one. */
function ultimateGuitarText(args: { html: string }): string | null {
  const match = args.html.match(/class="js-store"\s+data-content="([^"]*)"/)
  if (!match) return null
  const store = ugStoreSchema.safeParse(
    JSON.parse(decodeHtmlEntities({ text: match[1] })),
  )
  if (!store.success) return null
  const { tab, tab_view: view, results } = store.data.store.page.data
  if (view) {
    // `[ch]G[/ch]` marks a chord over the next line; `[tab]` groups them.
    const content = view.wiki_tab.content
      .replace(/\[\/?tab\]/g, '')
      .replace(/\[ch\]([^[]*)\[\/ch\]/g, '$1')
    return `${tab?.song_name ?? ''} — ${tab?.artist_name ?? ''}\n(Chord lines sit above the lyric line they belong to.)\n\n${content}`
  }
  if (results) {
    return results
      .map((r) => {
        return `${r.song_name} — ${r.artist_name} (${r.type}, ${r.rating?.toFixed(1)}★ from ${r.votes} votes): ${r.tab_url}`
      })
      .join('\n')
  }
  return null
}

async function fetchPage(args: {
  url: string
  ai: Ai | undefined
}): Promise<FetchOutput> {
  if (!/^https?:\/\//i.test(args.url)) {
    throw new Error('Only http(s) links can be fetched.')
  }
  // TODO: fall back to Browser Rendering (the BROWSER binding) for pages
  // that need JavaScript or block plain fetches.
  const res = await fetch(args.url, { headers: BROWSER_HEADERS })
  if (!res.ok) throw new Error(`${args.url} returned ${res.status}`)
  const type = res.headers.get('content-type') ?? ''
  const body = await res.text()
  if (!type.includes('html')) {
    return { url: res.url, content: truncate({ text: body }) }
  }
  const ug = ultimateGuitarText({ html: body })
  if (ug) return { url: res.url, content: truncate({ text: ug }) }
  if (!args.ai) throw new Error('fetch_page needs the AI binding.')
  const converted = await args.ai.toMarkdown({
    name: 'page.html',
    blob: new Blob([body], { type: 'text/html' }),
  })
  if (converted.format === 'error') {
    throw new Error(`Could not read ${args.url}: ${converted.error}`)
  }
  return { url: res.url, content: truncate({ text: converted.data }) }
}

// ── registry ─────────────────────────────────────────────────────────────────

export const songResearchToolEntries: ToolRegistryEntry<HostDeps>[] = [
  {
    id: 'youtube_video',
    name: 'YouTube Video',
    description:
      "A YouTube video's title, channel, description, length and keywords.",
    iconName: 'Video',
    color: 'rose',
    sideEffect: 'read',
    statusLabel: 'Watching ${url}',
    kind: 'ai-tool',
    inputSchema: youtubeInputSchema,
    outputSchema: youtubeOutputSchema,
    build: () => {
      return tool({
        description:
          "Read a YouTube video's details: title, channel, description (which often holds the lyrics, chords or where the song comes from), length and keywords.",
        inputSchema: youtubeInputSchema,
        execute: youtubeVideo,
      })
    },
  },
  {
    id: 'web_search',
    name: 'Web Search',
    description: 'Searches the web (OpenRouter web plugin) and cites sources.',
    iconName: 'Globe',
    color: 'sky',
    sideEffect: 'read',
    statusLabel: 'Searching the web for ${query}',
    kind: 'ai-tool',
    inputSchema: searchInputSchema,
    outputSchema: searchOutputSchema,
    build: (deps) => {
      return tool({
        description:
          'Search the web. Returns a summary of what was found and the pages it came from; read a page in full with fetch_page.',
        inputSchema: searchInputSchema,
        execute: ({ query }) => {
          return webSearch({ query, apiKey: deps.env.OPENROUTER_API_KEY })
        },
      })
    },
  },
  {
    id: 'fetch_page',
    name: 'Fetch Page',
    description:
      'Reads a web page as Markdown; Ultimate Guitar tab and search pages as their chords or results.',
    iconName: 'FileText',
    color: 'emerald',
    sideEffect: 'read',
    statusLabel: 'Reading ${url}',
    kind: 'ai-tool',
    inputSchema: fetchInputSchema,
    outputSchema: fetchOutputSchema,
    build: (deps) => {
      return tool({
        description:
          'Read a web page in full, as Markdown. Ultimate Guitar tab pages come back as the chord sheet (chord lines above their lyric line), and its search pages (https://www.ultimate-guitar.com/search.php?search_type=title&value=<song>) as a list of tabs with ratings.',
        inputSchema: fetchInputSchema,
        execute: ({ url }) => fetchPage({ url, ai: deps.env.AI }),
      })
    },
  },
]
