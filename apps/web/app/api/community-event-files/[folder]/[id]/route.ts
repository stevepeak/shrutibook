import { eq, schema } from '@app/db'

import { communityEventFiles } from '@/lib/community-event-files'
import { getDb } from '@/lib/db'
import { readSessionUser } from '@/lib/session'

/**
 * A community event's flyer or social image: public once the event is
 * approved (the calendar shows and offers it for download), admins only
 * before then.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ folder: string; id: string }> },
) {
  const { folder, id } = await params
  const db = getDb()
  const url = communityEventFiles.url(`${folder}/${id}`)
  const [owner] = [
    ...(await db
      .select({ status: schema.communityEvent.status })
      .from(schema.communityEvent)
      .where(eq(schema.communityEvent.flyerUrl, url))
      .limit(1)),
    ...(await db
      .select({ status: schema.communityEvent.status })
      .from(schema.communityEventImage)
      .innerJoin(
        schema.communityEvent,
        eq(
          schema.communityEvent.id,
          schema.communityEventImage.communityEventId,
        ),
      )
      .where(eq(schema.communityEventImage.url, url))
      .limit(1)),
  ]
  if (!owner) return new Response('Not found', { status: 404 })
  const isApproved = owner.status === 'approved'
  if (!isApproved && !(await readSessionUser(req, db))?.isAdmin) {
    return new Response('Not found', { status: 404 })
  }
  const response = await communityEventFiles.serve(`${folder}/${id}`)
  // A day's public cache keeps an unapproved file from staying out long.
  response.headers.set(
    'Cache-Control',
    isApproved ? 'public, max-age=86400' : 'private, no-store',
  )
  return response
}
