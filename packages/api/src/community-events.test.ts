import { freshDb } from '@app/db/testing'
import type { WorkflowsRpc } from '@app/workflows-client'
import { describe, expect, test } from 'bun:test'

import { communityEventFields, createCommunityEvent } from './community-events'
import { createCaller } from './index'

const workflows = {} as WorkflowsRpc
const admin = { id: 'u-1', email: 'admin@test', name: 'Admin', isAdmin: true }
const member = { id: 'u-2', email: 'bob@test', name: 'Bob' }

function submission(overrides: Record<string, unknown> = {}) {
  return communityEventFields.parse({
    town: 'mancos',
    name: 'Barn dance',
    host: 'Mancos Grange',
    date: '2099-06-01',
    startTime: '19:00',
    description: 'Live fiddle music.',
    cost: 'donation',
    contactEmail: 'host@test.com',
    contactPhone: '(970) 555-0100',
    ...overrides,
  })
}

describe('community events', () => {
  test('a submission shows on the calendar only once approved', async () => {
    const db = freshDb()
    const asVisitor = createCaller({ db, user: null, workflows })
    const asAdmin = createCaller({ db, user: admin, workflows })
    const { id } = await createCommunityEvent({
      db,
      fields: submission(),
      flyerUrl: '/api/community-event-files/x/flyer',
      images: [
        { url: '/api/community-event-files/x/a', isAiGenerated: true },
        { url: '/api/community-event-files/x/b', isAiGenerated: false },
      ],
    })

    expect(await asVisitor.communityEvents.upcoming()).toEqual([])
    const [pending] = await asAdmin.communityEvents.list({ status: 'pending' })
    expect(pending?.contactEmail).toBe('host@test.com')
    expect(pending?.contactPhone).toBe('(970) 555-0100')

    await asAdmin.communityEvents.setStatus({ id, status: 'approved' })
    const [event] = await asVisitor.communityEvents.upcoming()
    expect(event?.name).toBe('Barn dance')
    expect(event?.images).toEqual([
      { url: '/api/community-event-files/x/a', isAiGenerated: true },
      { url: '/api/community-event-files/x/b', isAiGenerated: false },
    ])
    expect(event).not.toHaveProperty('contactEmail')
    expect(event).not.toHaveProperty('contactPhone')
    expect(
      await asVisitor.communityEvents.upcoming({ town: 'dolores' }),
    ).toEqual([])
  })

  test('past events drop off the calendar', async () => {
    const db = freshDb()
    const asAdmin = createCaller({ db, user: admin, workflows })
    const { id } = await createCommunityEvent({
      db,
      fields: submission({ date: '2001-01-01' }),
      flyerUrl: null,
      images: [],
    })
    await asAdmin.communityEvents.setStatus({ id, status: 'approved' })
    expect(await asAdmin.communityEvents.upcoming()).toEqual([])
  })

  test('a repeating event shows once, by when it next happens', async () => {
    const db = freshDb()
    const asAdmin = createCaller({ db, user: admin, workflows })
    const weekly = await createCommunityEvent({
      db,
      // A Thursday long ago, repeating every week with no end.
      fields: submission({ date: '2001-01-04', recurrence: 'weekly' }),
      flyerUrl: null,
      images: [],
    })
    const ended = await createCommunityEvent({
      db,
      fields: submission({
        date: '2001-01-04',
        recurrence: 'weekly',
        recurrenceUntil: '2001-02-01',
      }),
      flyerUrl: null,
      images: [],
    })
    for (const { id } of [weekly, ended]) {
      await asAdmin.communityEvents.setStatus({ id, status: 'approved' })
    }
    const events = await asAdmin.communityEvents.upcoming()
    expect(events.map((event) => event.id)).toEqual([weekly.id])
    const [event] = events
    expect(event && new Date(`${event.nextDate}T00:00:00Z`).getUTCDay()).toBe(4)
  })

  test('a repeat can’t end before it starts', () => {
    expect(() =>
      submission({ recurrence: 'weekly', recurrenceUntil: '2099-05-01' }),
    ).toThrow('It can’t end before it starts')
  })

  test('an admin can edit a submission, its images and flyer', async () => {
    const db = freshDb()
    const asAdmin = createCaller({ db, user: admin, workflows })
    const { id } = await createCommunityEvent({
      db,
      fields: submission(),
      flyerUrl: '/api/community-event-files/x/flyer',
      images: [{ url: '/api/community-event-files/x/a', isAiGenerated: false }],
    })
    await asAdmin.communityEvents.setStatus({ id, status: 'approved' })
    await asAdmin.communityEvents.update({
      id,
      event: submission({ name: 'Barn dance (fixed)', town: 'dolores' }),
    })
    await asAdmin.communityEvents.setImageAi({
      url: '/api/community-event-files/x/a',
      isAiGenerated: true,
    })
    await asAdmin.communityEvents.removeFlyer({ id })

    const [event] = await asAdmin.communityEvents.list({ status: 'approved' })
    expect(event?.name).toBe('Barn dance (fixed)')
    expect(event?.town).toBe('dolores')
    expect(event?.flyerUrl).toBeNull()
    expect(event?.images[0]?.isAiGenerated).toBe(true)

    await asAdmin.communityEvents.removeImage({
      url: '/api/community-event-files/x/a',
    })
    const [after] = await asAdmin.communityEvents.list({ status: 'approved' })
    expect(after?.images).toEqual([])
  })

  test('only admins review', async () => {
    const db = freshDb()
    const asMember = createCaller({ db, user: member, workflows })
    await expect(
      asMember.communityEvents.list({ status: 'pending' }),
    ).rejects.toThrow('FORBIDDEN')
    await expect(
      asMember.communityEvents.update({ id: 'x', event: submission() }),
    ).rejects.toThrow('FORBIDDEN')
  })

  test('the submitter gives their email', () => {
    expect(() => submission({ contactEmail: null })).toThrow()
    expect(() => submission({ contactEmail: 'not-an-email' })).toThrow(
      'Add your email',
    )
  })

  test('the submitter gives their phone number', () => {
    expect(() => submission({ contactPhone: null })).toThrow()
    expect(() => submission({ contactPhone: '123' })).toThrow(
      'Add your phone number',
    )
  })

  test('a paid event says what it costs', () => {
    expect(() => submission({ cost: 'paid' })).toThrow('Say what it costs')
    expect(submission({ cost: 'paid', costDetails: '$15' }).costDetails).toBe(
      '$15',
    )
  })
})
