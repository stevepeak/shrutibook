import type {
  StartGraphRunInput,
  StartGraphRunResult,
} from '@stevepeak/007/engine'

import type { ChatMessage, ChatTriggerInput, ChatUser } from './chat'
import type { SongImportTriggerInput } from './song-import'

export * from './chat'
export * from './song-import'

/**
 * 007 run options for `startTriggeredRun`. Identity is opaque to the worker:
 * `correlationId` carries the data scope, `subjectId` the entity the run is
 * about (see @app/wf-host `buildRunDeps`).
 */
export interface TriggeredRunOpts {
  subjectId?: string
  correlationId?: string
  promptVariables?: Record<string, string | undefined>
}

/**
 * RPC surface the workflows worker exposes via service binding.
 *
 * The 007 methods take the SDK's OWN types (`/engine` has no Cloudflare or DB
 * imports precisely so a service boundary can be typed with them) — don't
 * restate them here.
 */
export interface WorkflowsRpc {
  /** 007: start the workflow version assigned to an event trigger. */
  startTriggeredRun(
    triggerKind: string,
    triggerInput: unknown,
    opts?: TriggeredRunOpts,
  ): Promise<StartGraphRunResult>
  /** 007: start a specific authored version (backs the SDK's `retryRun`). */
  startGraphRun(input: StartGraphRunInput): Promise<StartGraphRunResult>
  /** 007: start (or restart) the workflow that runs an eval sweep. */
  startEvalSweep(input: { evalRunId: string }): Promise<{ started: boolean }>
  /** Chat: a signed WebSocket URL into the room's ChatRoom DO for `user`. */
  chatConnect(input: { roomId: string; user: ChatUser }): Promise<{
    url: string
  }>
  /** Chat: fan a stored message out to everyone in the room. */
  chatPublish(input: { roomId: string; message: ChatMessage }): Promise<void>
  /** Chat: start the 007 `chat_message` run that writes the assistant reply. */
  chatReply(input: {
    roomId: string
    actorId: string
    trigger: ChatTriggerInput
  }): Promise<{ workflowRunId: string }>
  /**
   * Song import: start the 007 `song_import` run that fills the song in,
   * acting as `actorId` (its app MCP tools edit the song as them).
   */
  songImport(input: {
    actorId: string
    trigger: SongImportTriggerInput
  }): Promise<{ workflowRunId: string }>
}
