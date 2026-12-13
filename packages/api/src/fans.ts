import { and, asc, eq, schema } from '@app/db'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'

import { optionalText, optionalUrl, patchShape } from './fields'
import { bandProcedure, router } from './trpc'

// TODO: an unsubscribe/opt-out flag once messages actually go out.
export const fanFields = z.object({
  name: optionalText(200).default(null),
  email: optionalText(320)
    .refine((value) => value === null || z.email().safeParse(value).success, {
      message: 'Must be an email address',
    })
    .transform((value) => value?.toLowerCase() ?? null)
    .default(null),
  phone: optionalText(50).default(null),
  /** Markdown. */
  notes: optionalText(20_000).default(null),
  instagramUrl: optionalUrl.default(null),
  facebookUrl: optionalUrl.default(null),
  linkUrl: optionalUrl.default(null),
  linkTitle: optionalText(80).default(null),
})

export const fanPatchFields = z.object(patchShape(fanFields.shape))

const fanIdInput = z.object({ id: z.string() })

const fanColumns = {
  id: schema.fan.id,
  name: schema.fan.name,
  email: schema.fan.email,
  phone: schema.fan.phone,
  notes: schema.fan.notes,
  instagramUrl: schema.fan.instagramUrl,
  facebookUrl: schema.fan.facebookUrl,
  linkUrl: schema.fan.linkUrl,
  linkTitle: schema.fan.linkTitle,
  lastMessagedAt: schema.fan.lastMessagedAt,
}

const markMessagedInput = z.object({
  id: z.string(),
  /** Defaults to now. */
  at: z.iso.datetime({ offset: true }).optional(),
})

/** The signed-in user's fans — who to contact when there's a new event. */
export const fansRouter = router({
  /** In the order they were added. */
  list: bandProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db
      .select(fanColumns)
      .from(schema.fan)
      .where(eq(schema.fan.bandId, ctx.band.id))
      .orderBy(asc(schema.fan.createdAt))
    return rows.map((row) => ({
      ...row,
      lastMessagedAt: row.lastMessagedAt?.toISOString() ?? null,
    }))
  }),

  create: bandProcedure.input(fanFields).mutation(async ({ ctx, input }) => {
    if (!input.name && !input.email && !input.phone) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Add a name, an email or a phone number',
      })
    }
    const id = crypto.randomUUID()
    await ctx.db.insert(schema.fan).values({
      ...input,
      id,
      bandId: ctx.band.id,
      createdAt: new Date(),
    })
    return { id }
  }),

  /** Saves any of the fan's fields. */
  update: bandProcedure
    .input(fanPatchFields.extend({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...fields } = input
      const owned = and(
        eq(schema.fan.id, id),
        eq(schema.fan.bandId, ctx.band.id),
      )
      const [row] = await ctx.db
        .select({ id: schema.fan.id })
        .from(schema.fan)
        .where(owned)
        .limit(1)
      if (!row) throw new TRPCError({ code: 'NOT_FOUND' })
      if (Object.keys(fields).length > 0) {
        await ctx.db.update(schema.fan).set(fields).where(owned)
      }
      return { ok: true }
    }),

  /** Records that the fan was just messaged (or at `at`). */
  markMessaged: bandProcedure
    .input(markMessagedInput)
    .mutation(async ({ ctx, input }) => {
      const lastMessagedAt = input.at ? new Date(input.at) : new Date()
      const updated = await ctx.db
        .update(schema.fan)
        .set({ lastMessagedAt })
        .where(
          and(eq(schema.fan.id, input.id), eq(schema.fan.bandId, ctx.band.id)),
        )
        .returning({ id: schema.fan.id })
      if (updated.length === 0) throw new TRPCError({ code: 'NOT_FOUND' })
      return { lastMessagedAt: lastMessagedAt.toISOString() }
    }),

  delete: bandProcedure.input(fanIdInput).mutation(async ({ ctx, input }) => {
    await ctx.db
      .delete(schema.fan)
      .where(
        and(eq(schema.fan.id, input.id), eq(schema.fan.bandId, ctx.band.id)),
      )
    return { ok: true }
  }),
})
