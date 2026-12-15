import { LoadingState } from '@/components/states'

/**
 * Shown in the main pane the moment an app link is clicked, while the server
 * renders the page — the sidebar stays put. It also bounds prefetching: a
 * prefetched link fetches only down to this boundary, not a full render.
 */
export default function AppLoading() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:px-8 md:py-10">
      <LoadingState variant="block" />
    </main>
  )
}
