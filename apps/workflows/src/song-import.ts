import { createDb, eq, schema } from '@app/db'
import { ensureSongImportWorkflow } from '@app/wf-host'
import {
  SONG_IMPORT_TRIGGER_KIND,
  type SongImportTriggerInput,
} from '@app/workflows-client'
import type { RunContext } from '@stevepeak/007'
import { startGraphRun } from '@stevepeak/007/cloudflare'
import { createWfDb } from '@stevepeak/007/storage'

/**
 * Start the 007 run that fills `trigger.songId` in, as `actorId`. The song
 * row already says `importStatus: 'running'`; the run hooks (below) clear it.
 */
export async function songImport(
  env: Env,
  input: { actorId: string; trigger: SongImportTriggerInput },
): Promise<{ workflowRunId: string }> {
  const assigned = await ensureSongImportWorkflow(createWfDb(env.WF_DB))
  const run = await startGraphRun(env, {
    workflowVersionId: assigned.versionId,
    triggerKind: SONG_IMPORT_TRIGGER_KIND,
    triggerInput: input.trigger,
    subjectId: input.trigger.songId,
    actorId: input.actorId,
    hostContext: { songId: input.trigger.songId },
  })
  return { workflowRunId: run.workflowRunId }
}

/** Mark a finished `song_import` run's song done (or failed). */
export async function finishSongImport(
  ctx: RunContext,
  args: { isFailed: boolean },
): Promise<void> {
  const songId = ctx.hostContext?.songId
  if (ctx.triggerKind !== SONG_IMPORT_TRIGGER_KIND || !songId) return
  // The hooks run inside this Worker (RunRoom / GraphWorkflow), so `env` is ours.
  const env = ctx.env as Env
  await createDb(env.DB)
    .update(schema.song)
    .set({ importStatus: args.isFailed ? 'failed' : null })
    .where(eq(schema.song.id, songId))
}
