import type { HostDeps } from '@app/wf-host'
import {
  type ChatMessage,
  chatMessageSchema,
  chatRoomIdSchema,
  type ChatTriggerInput,
  chatTriggerInputSchema,
  type ChatUser,
  chatUserSchema,
  type SongImportTriggerInput,
  songImportTriggerInputSchema,
  type TriggeredRunOpts,
  type WorkflowsRpc,
} from '@app/workflows-client'
import * as Sentry from '@sentry/cloudflare'
import { resolveAssignedVersion } from '@stevepeak/007'
import {
  startEvalSweepWorkflow,
  startGraphRun,
} from '@stevepeak/007/cloudflare'
// Durable classes come from the Worker-only `/runtime` subpath (they import
// `cloudflare:workers`); the barrel stays import-safe for the web app.
import {
  makeEvalSweepWorkflow,
  makeGraphWorkflow,
  makeRunRoom,
} from '@stevepeak/007/cloudflare/runtime'
import type {
  StartGraphRunInput,
  StartGraphRunResult,
} from '@stevepeak/007/engine'
import { createWfDb } from '@stevepeak/007/storage'
import { WorkerEntrypoint } from 'cloudflare:workers'
import { z } from 'zod'

import { verifyChatToken } from './auth'
import { chatConnect, chatPublish, chatReply, workerWfConfig } from './chat'
import {
  CHAT_USER_HEADER,
  ChatRoom as ChatRoomBase,
} from './durable-objects/chat-room'
import { createEvalSweepClient } from './eval-sweep-client'
import { handleNotificationsBatch } from './queues/notifications'
import { sentryOptions } from './sentry'
import { songImport } from './song-import'

// ── 007 ──────────────────────────────────────────────────────────────────────
// The SDK's durable classes, bound in wrangler.jsonc as GRAPH_WORKFLOW,
// EVAL_SWEEP_WORKFLOW and RUN_ROOM. Every exported class is wrapped with
// Sentry — each runs in its own invocation, so each needs its own init.
export const GraphWorkflow = Sentry.instrumentWorkflowWithSentry(
  sentryOptions,
  makeGraphWorkflow<HostDeps, Env>(workerWfConfig),
)
export const EvalSweepWorkflow = Sentry.instrumentWorkflowWithSentry(
  sentryOptions,
  makeEvalSweepWorkflow<Env>({ createClient: createEvalSweepClient }),
)
export const RunRoom = Sentry.instrumentDurableObjectWithSentry(
  sentryOptions,
  makeRunRoom<HostDeps, Env>(workerWfConfig),
)

// ── Chat ─────────────────────────────────────────────────────────────────────
// Presence, typing and live fan-out for the app chat (see src/chat.ts).
export const ChatRoom = Sentry.instrumentDurableObjectWithSentry(
  sentryOptions,
  ChatRoomBase,
)

/** Start the workflow version assigned to `triggerKind`. */
async function startTriggeredRun(
  env: Env,
  triggerKind: string,
  triggerInput: unknown,
  opts: TriggeredRunOpts = {},
): Promise<StartGraphRunResult> {
  const assigned = await resolveAssignedVersion(createWfDb(env.WF_DB), {
    triggerKind,
  })
  if (!assigned) {
    throw new Error(
      `No workflow assigned for trigger "${triggerKind}". Author and publish one in /workflows and assign it to this trigger.`,
    )
  }
  return await startGraphRun(env, {
    workflowVersionId: assigned.versionId,
    triggerKind,
    triggerInput,
    subjectId: opts.subjectId,
    correlationId: opts.correlationId,
    promptVariables: opts.promptVariables,
  })
}

/**
 * Service-binding RPC entrypoint. Called from the web Worker:
 *
 *   const run = await env.WORKFLOWS.startTriggeredRun('chat_message', input)
 */
class WorkflowsService extends WorkerEntrypoint<Env> implements WorkflowsRpc {
  async startTriggeredRun(
    triggerKind: string,
    triggerInput: unknown,
    opts?: TriggeredRunOpts,
  ): Promise<StartGraphRunResult> {
    return await startTriggeredRun(this.env, triggerKind, triggerInput, opts)
  }

  /** Start a specific authored version — backs the SDK's `retryRun` hook. */
  async startGraphRun(input: StartGraphRunInput): Promise<StartGraphRunResult> {
    return await startGraphRun(this.env, input)
  }

  /** Start the workflow that runs an eval sweep, or restart one that died. */
  async startEvalSweep(input: {
    evalRunId: string
  }): Promise<{ started: boolean }> {
    return await startEvalSweepWorkflow(this.env, input)
  }

  async chatConnect(input: {
    roomId: string
    user: ChatUser
  }): Promise<{ url: string }> {
    return await chatConnect(this.env, input)
  }

  async chatPublish(input: {
    roomId: string
    message: ChatMessage
  }): Promise<void> {
    await chatPublish(this.env, input)
  }

  async chatReply(input: {
    roomId: string
    actorId: string
    trigger: ChatTriggerInput
  }): Promise<{ workflowRunId: string }> {
    return await chatReply(this.env, input)
  }

  async songImport(input: {
    actorId: string
    trigger: SongImportTriggerInput
  }): Promise<{ workflowRunId: string }> {
    return await songImport(this.env, input)
  }

  /**
   * HTTP surface — the chat WebSocket, plus the bearer-gated `next dev`
   * fallback for when the service binding isn't wired.
   */
  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const env = this.env

    // GET /chat/:roomId/ws?token=  — WebSocket into the room's ChatRoom DO.
    // The token (minted by the web app's `chat.connect`) names the user.
    const chatMatch = url.pathname.match(/^\/chat\/([^/]+)\/ws$/)
    if (chatMatch) {
      const roomId = chatMatch[1]
      const user = await verifyChatToken({
        token: url.searchParams.get('token') ?? '',
        roomId,
        secret: env.TOKEN_SIGNING_KEY,
      })
      if (!user) return new Response('unauthorized', { status: 401 })
      const headers = new Headers(request.headers)
      headers.set(CHAT_USER_HEADER, JSON.stringify(user))
      const room = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(roomId))
      return await room.fetch(new Request(request, { headers }))
    }

    // POST /chat/{connect,publish,reply} — the chat half of the `next dev`
    // HTTP fallback; same bearer gate as the 007 routes below.
    if (request.method === 'POST' && url.pathname.startsWith('/chat/')) {
      const secret = env.WORKFLOWS_SHARED_SECRET
      const auth = request.headers.get('authorization') ?? ''
      if (!secret || !safeEqual(auth, `Bearer ${secret}`)) {
        return new Response('unauthorized', { status: 401 })
      }
      const body: unknown = await request.json()
      if (url.pathname === '/chat/connect') {
        const input = chatConnectInput.parse(body)
        return Response.json(await chatConnect(env, input))
      }
      if (url.pathname === '/chat/publish') {
        await chatPublish(env, chatPublishInput.parse(body))
        return Response.json({ ok: true })
      }
      if (url.pathname === '/chat/reply') {
        return Response.json(await chatReply(env, chatReplyInput.parse(body)))
      }
    }

    // POST /song-imports — the song import half of the same fallback.
    if (request.method === 'POST' && url.pathname === '/song-imports') {
      const secret = env.WORKFLOWS_SHARED_SECRET
      const auth = request.headers.get('authorization') ?? ''
      if (!secret || !safeEqual(auth, `Bearer ${secret}`)) {
        return new Response('unauthorized', { status: 401 })
      }
      const input = songImportInput.parse(await request.json())
      return Response.json(await songImport(env, input))
    }

    // POST /graph-runs | /triggered-runs | /eval-sweeps — the 007 half of the
    // `next dev` HTTP fallback (apps/web/lib/workflows.ts). Production uses the
    // service binding. Bearer-gated and fails CLOSED: with no
    // WORKFLOWS_SHARED_SECRET set these routes are unreachable.
    if (
      request.method === 'POST' &&
      ['/graph-runs', '/triggered-runs', '/eval-sweeps'].includes(url.pathname)
    ) {
      const secret = env.WORKFLOWS_SHARED_SECRET
      const auth = request.headers.get('authorization') ?? ''
      if (!secret || !safeEqual(auth, `Bearer ${secret}`)) {
        return new Response('unauthorized', { status: 401 })
      }
      if (url.pathname === '/graph-runs') {
        const input = await request.json<StartGraphRunInput>()
        return Response.json(await startGraphRun(env, input))
      }
      if (url.pathname === '/triggered-runs') {
        const body = await request.json<{
          triggerKind: string
          triggerInput: unknown
          opts?: TriggeredRunOpts
        }>()
        return Response.json(
          await startTriggeredRun(
            env,
            body.triggerKind,
            body.triggerInput,
            body.opts,
          ),
        )
      }
      const input = await request.json<{ evalRunId: string }>()
      return Response.json(await startEvalSweepWorkflow(env, input))
    }

    if (url.pathname === '/' || url.pathname === '/health') {
      return Response.json({ ok: true, service: 'shrutibook-workflows' })
    }

    return new Response('not found', { status: 404 })
  }

  /** Queue consumer — runs once per batch. */
  override async queue(batch: MessageBatch<unknown>): Promise<void> {
    // Prefix match: staging's queue is `shrutibook-notifications-staging`.
    if (batch.queue.startsWith('shrutibook-notifications')) {
      await handleNotificationsBatch(batch, this.env)
    }
  }
}

const chatConnectInput = z.object({
  roomId: chatRoomIdSchema,
  user: chatUserSchema,
})
const chatPublishInput = z.object({
  roomId: chatRoomIdSchema,
  message: chatMessageSchema,
})
const songImportInput = z.object({
  actorId: z.string(),
  trigger: songImportTriggerInputSchema,
})
const chatReplyInput = z.object({
  roomId: chatRoomIdSchema,
  actorId: z.string(),
  trigger: chatTriggerInputSchema,
})

// Errors in RPC calls, fetch and queue handlers all reach Sentry.
export default Sentry.withSentry(sentryOptions, WorkflowsService)

/**
 * Length-independent equality for the shared-secret check, so a wrong token
 * can't be recovered byte-by-byte from response timing.
 */
function safeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length)
  let diff = a.length ^ b.length
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  }
  return diff === 0
}
