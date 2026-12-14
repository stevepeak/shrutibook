import {
  and,
  asc,
  type DB,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  or,
  schema,
} from '@app/db'
import { nextOccurrence, RECURRENCES } from '@app/utils'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'

import { optionalText, optionalUrl } from './fields'
import { adminProcedure, publicProcedure, router } from './trpc'

/** Most social-media images one submission can carry. */
export const MAX_COMMUNITY_EVENT_IMAGES = 6

/** The towns' clocks: "upcoming" means from today in Colorado. */
const TIME_ZONE = 'America/Denver'

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a time like 19:00')

/**
 * What the public form sends (`/community/submit`), besides its files. The
 * submit route parses it from the multipart body's `event` field.
 */
export const communityEventFields = z
  .object({
    town: z.enum(schema.COMMUNITY_TOWNS),
    name: z.string().trim().min(1).max(200),
    host: z.string().trim().min(1).max(200),
    date: z.iso.date(),
    recurrence: z.enum(RECURRENCES).nullable().default(null),
    recurrenceUntil: z.iso.date().nullable().default(null),
    startTime: time,
    endTime: time.nullable().default(null),
    venue: optionalText(200).default(null),
    description: z.string().trim().min(1).max(5_000),
    cost: z.enum(schema.COMMUNITY_EVENT_COSTS),
    costDetails: optionalText(200).default(null),
    registrationUrl: optionalUrl.default(null),
    contactEmail: z.string().trim().pipe(z.email('Add your email').max(320)),
    contactPhone: z
      .string()
      .trim()
      .max(50)
      .refine((phone) => phone.replaceAll(/\D/g, '').length >= 7, {
        message: 'Add your phone number',
      }),
  })
  .refine(
    (event) => !event.recurrenceUntil || event.recurrenceUntil >= event.date,
    { message: 'It can’t end before it starts', path: ['recurrenceUntil'] },
  )
  .transform((event) =>
    event.recurrence ? event : { ...event, recurrenceUntil: null },
  )
  .refine((event) => event.cost !== 'paid' || event.costDetails, {
    message: 'Say what it costs',
    path: ['costDetails'],
  })
type CommunityEventFields = z.infer<typeof communityEventFields>

/** Stores a submission, pending review, with its already-uploaded files. */
export async function createCommunityEvent(args: {
  db: DB
  fields: CommunityEventFields
  flyerUrl: string | null
  images: { url: string; isAiGenerated: boolean }[]
}): Promise<{ id: string }> {
  const id = crypto.randomUUID()
  await args.db.batch([
    args.db.insert(schema.communityEvent).values({
      ...args.fields,
      id,
      flyerUrl: args.flyerUrl,
      createdAt: new Date(),
    }),
    ...args.images.map((image, position) =>
      args.db.insert(schema.communityEventImage).values({
        id: crypto.randomUUID(),
        communityEventId: id,
        url: image.url,
        isAiGenerated: image.isAiGenerated,
        position,
      }),
    ),
  ])
  return { id }
}

/** Today as `YYYY-MM-DD` in the towns' time zone. */
function today(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: TIME_ZONE })
}

const publicColumns = {
  id: schema.communityEvent.id,
  town: schema.communityEvent.town,
  name: schema.communityEvent.name,
  host: schema.communityEvent.host,
  date: schema.communityEvent.date,
  recurrence: schema.communityEvent.recurrence,
  recurrenceUntil: schema.communityEvent.recurrenceUntil,
  startTime: schema.communityEvent.startTime,
  endTime: schema.communityEvent.endTime,
  venue: schema.communityEvent.venue,
  description: schema.communityEvent.description,
  cost: schema.communityEvent.cost,
  costDetails: schema.communityEvent.costDetails,
  registrationUrl: schema.communityEvent.registrationUrl,
  flyerUrl: schema.communityEvent.flyerUrl,
}

/** Each event's images, in the order they were submitted. */
async function withImages<T extends { id: string }>(
  db: DB,
  events: T[],
): Promise<(T & { images: { url: string; isAiGenerated: boolean }[] })[]> {
  const ids = events.map((event) => event.id)
  const images =
    ids.length === 0
      ? []
      : await db
          .select({
            communityEventId: schema.communityEventImage.communityEventId,
            url: schema.communityEventImage.url,
            isAiGenerated: schema.communityEventImage.isAiGenerated,
          })
          .from(schema.communityEventImage)
          .where(inArray(schema.communityEventImage.communityEventId, ids))
          .orderBy(asc(schema.communityEventImage.position))
  return events.map((event) => ({
    ...event,
    images: images
      .filter((image) => image.communityEventId === event.id)
      .map(({ url, isAiGenerated }) => ({ url, isAiGenerated })),
  }))
}

/**
 * The Mancos & Dolores community calendar: approved submissions for anyone,
 * and the admin's review queue.
 */
export const communityEventsRouter = router({
  /**
   * Approved events still to come, by when they next happen — a repeating
   * event once, with its `nextDate`. Never the contact details.
   */
  upcoming: publicProcedure
    .input(
      z.object({ town: z.enum(schema.COMMUNITY_TOWNS).nullable() }).optional(),
    )
    .query(async ({ ctx, input }) => {
      const town = input?.town ?? null
      const from = today()
      const rows = await ctx.db
        .select(publicColumns)
        .from(schema.communityEvent)
        .where(
          and(
            eq(schema.communityEvent.status, 'approved'),
            or(
              gte(schema.communityEvent.date, from),
              and(
                isNotNull(schema.communityEvent.recurrence),
                or(
                  isNull(schema.communityEvent.recurrenceUntil),
                  gte(schema.communityEvent.recurrenceUntil, from),
                ),
              ),
            ),
            town ? eq(schema.communityEvent.town, town) : undefined,
          ),
        )
      const events = rows
        .map((event) => ({
          ...event,
          nextDate: nextOccurrence({
            date: event.date,
            recurrence: event.recurrence,
            until: event.recurrenceUntil,
            from,
          }),
        }))
        .filter((event): event is typeof event & { nextDate: string } =>
          Boolean(event.nextDate),
        )
        .sort(
          (a, b) =>
            a.nextDate.localeCompare(b.nextDate) ||
            a.startTime.localeCompare(b.startTime),
        )
      return await withImages(ctx.db, events)
    }),

  /** Submissions with this status, newest first, for review. */
  list: adminProcedure
    .input(z.object({ status: z.enum(schema.COMMUNITY_EVENT_STATUSES) }))
    .query(async ({ ctx, input }) => {
      const events = await ctx.db
        .select({
          ...publicColumns,
          contactEmail: schema.communityEvent.contactEmail,
          contactPhone: schema.communityEvent.contactPhone,
          status: schema.communityEvent.status,
          createdAt: schema.communityEvent.createdAt,
        })
        .from(schema.communityEvent)
        .where(eq(schema.communityEvent.status, input.status))
        .orderBy(desc(schema.communityEvent.createdAt))
      return await withImages(ctx.db, events)
    }),

  /** Approve (shows on the calendar) or reject a submission. */
  // TODO: delete a rejected submission's files from R2 after a while.
  setStatus: adminProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum(schema.COMMUNITY_EVENT_STATUSES),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(schema.communityEvent)
        .set({ status: input.status, reviewedAt: new Date() })
        .where(eq(schema.communityEvent.id, input.id))
        .returning({ id: schema.communityEvent.id })
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND' })
      return { ok: true }
    }),

  /** Rewrites a submission's details; its status and files stay as they are. */
  update: adminProcedure
    .input(z.object({ id: z.string(), event: communityEventFields }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db
        .update(schema.communityEvent)
        .set(input.event)
        .where(eq(schema.communityEvent.id, input.id))
        .returning({ id: schema.communityEvent.id })
      if (!updated) throw new TRPCError({ code: 'NOT_FOUND' })
      return { ok: true }
    }),

  /** Corrects whether a social image is AI-generated. */
  setImageAi: adminProcedure
    .input(z.object({ url: z.string(), isAiGenerated: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(schema.communityEventImage)
        .set({ isAiGenerated: input.isAiGenerated })
        .where(eq(schema.communityEventImage.url, input.url))
      return { ok: true }
    }),

  /** Drops a social image from its event. */
  // TODO: delete the R2 object too (packages/api has no bucket binding).
  removeImage: adminProcedure
    .input(z.object({ url: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .delete(schema.communityEventImage)
        .where(eq(schema.communityEventImage.url, input.url))
      return { ok: true }
    }),

  /** Drops an event's flyer. */
  removeFlyer: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(schema.communityEvent)
        .set({ flyerUrl: null })
        .where(eq(schema.communityEvent.id, input.id))
      return { ok: true }
    }),
})
