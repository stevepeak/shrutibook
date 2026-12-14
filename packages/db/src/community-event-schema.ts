import { RECURRENCES } from '@app/utils'
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Community calendar: events anyone can submit from the public
// `/community/submit` page, for Mancos and Dolores. Not a band's events —
// they're reviewed by an admin before the public calendar shows them.

export const COMMUNITY_TOWNS = ['mancos', 'dolores'] as const
export type CommunityTown = (typeof COMMUNITY_TOWNS)[number]

/** `paid` has its price in `costDetails`. */
export const COMMUNITY_EVENT_COSTS = ['free', 'donation', 'paid'] as const
export type CommunityEventCost = (typeof COMMUNITY_EVENT_COSTS)[number]

/** Only `approved` events show on the public calendar. */
export const COMMUNITY_EVENT_STATUSES = [
  'pending',
  'approved',
  'rejected',
] as const
export type CommunityEventStatus = (typeof COMMUNITY_EVENT_STATUSES)[number]

/** An event someone from the community submitted. */
export const communityEvent = sqliteTable(
  'community_event',
  {
    id: text('id').primaryKey(),
    town: text('town', { enum: COMMUNITY_TOWNS }).notNull(),
    name: text('name').notNull(),
    /** Who's hosting, e.g. a person or organisation. */
    host: text('host').notNull(),
    /** Calendar day as `YYYY-MM-DD`: the first one, for a repeating event. */
    date: text('date').notNull(),
    /** How it repeats from `date` (e.g. every Thursday); `null` for once. */
    recurrence: text('recurrence', { enum: RECURRENCES }),
    /** The last day it may repeat on, `YYYY-MM-DD`; `null` for no end. */
    recurrenceUntil: text('recurrence_until'),
    /** `HH:MM`, 24-hour, local time. */
    startTime: text('start_time').notNull(),
    endTime: text('end_time'),
    /** The venue or address within the town. */
    venue: text('venue'),
    description: text('description').notNull(),
    cost: text('cost', { enum: COMMUNITY_EVENT_COSTS }).notNull(),
    /** e.g. `$15`, `$10–20 sliding scale`, or a suggested donation. */
    costDetails: text('cost_details'),
    registrationUrl: text('registration_url'),
    /** `/api/community-event-files/…`, set by the submit route. */
    flyerUrl: text('flyer_url'),
    /** The submitter's email, for the admin only — never shown publicly. */
    contactEmail: text('contact_email'),
    /** The submitter's phone, for the admin only — never shown publicly. */
    contactPhone: text('contact_phone'),
    status: text('status', { enum: COMMUNITY_EVENT_STATUSES })
      .notNull()
      .default('pending'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    reviewedAt: integer('reviewed_at', { mode: 'timestamp_ms' }),
  },
  (t) => [index('community_event_status_date_idx').on(t.status, t.date)],
)

/** An image the submitter offers for posting the event on social media. */
export const communityEventImage = sqliteTable(
  'community_event_image',
  {
    id: text('id').primaryKey(),
    communityEventId: text('community_event_id')
      .notNull()
      .references(() => communityEvent.id, { onDelete: 'cascade' }),
    /** `/api/community-event-files/…`. */
    url: text('url').notNull(),
    /** Some accounts won't post AI-generated images, so every image says. */
    isAiGenerated: integer('is_ai_generated', { mode: 'boolean' }).notNull(),
    position: integer('position').notNull(),
  },
  (t) => [index('community_event_image_event_idx').on(t.communityEventId)],
)
