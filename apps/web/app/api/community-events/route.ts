import {
  communityEventFields,
  createCommunityEvent,
  MAX_COMMUNITY_EVENT_IMAGES,
} from '@app/api'
import { z } from 'zod'

import { notifyAdminsOfCommunityEvent } from '@/lib/community-event-email'
import { communityEventFiles } from '@/lib/community-event-files'
import { cfWaitUntil } from '@/lib/cf-env'
import { getDb } from '@/lib/db'
import { verifyTurnstile } from '@/lib/turnstile-verify'

/** Each social image's "is this AI-generated?" answer, in upload order. */
const aiFlagsSchema = z.array(z.enum(['true', 'false']))

function error(message: string, status: number): Response {
  return Response.json({ error: message }, { status })
}

/** A file that fails `communityEventFiles`' type and size limits, or null. */
function fileProblem(file: File): string | null {
  if (!communityEventFiles.contentTypes.includes(file.type)) {
    return `${file.name}: use a PNG, JPEG, WebP or GIF image`
  }
  if (file.size > communityEventFiles.maxBytes) {
    return `${file.name}: images must be 10 MB or smaller`
  }
  return null
}

/**
 * The public "submit an event" form (`/community/submit`). Multipart:
 * `event` (JSON of `communityEventFields`), `turnstileToken`, an optional
 * `flyer`, and `images` with a parallel `imageAi` ("true"/"false") each.
 * Stored pending an admin's review; the admins are emailed about it.
 * TODO: rate limit per IP, beyond Turnstile.
 */
export async function POST(req: Request): Promise<Response> {
  const form = await req.formData().catch(() => null)
  if (!form) return error('Invalid request', 400)

  const token = form.get('turnstileToken')
  const isHuman = await verifyTurnstile({
    token: typeof token === 'string' ? token : null,
    ip: req.headers.get('cf-connecting-ip'),
  })
  if (!isHuman) return error('Please complete the bot check and try again', 403)

  const rawEvent = form.get('event')
  let eventJson: unknown = null
  try {
    eventJson = JSON.parse(typeof rawEvent === 'string' ? rawEvent : '')
  } catch {
    return error('Invalid request', 400)
  }
  const fields = communityEventFields.safeParse(eventJson)
  if (!fields.success) {
    return error(fields.error.issues[0]?.message ?? 'Invalid event', 400)
  }

  const flyerField = form.get('flyer')
  const flyer = flyerField instanceof File ? flyerField : null
  const images = form.getAll('images').filter((f) => f instanceof File)
  const aiFlags = aiFlagsSchema.safeParse(form.getAll('imageAi'))
  if (!aiFlags.success || aiFlags.data.length !== images.length) {
    return error('Say whether each image is AI-generated', 400)
  }
  if (images.length > MAX_COMMUNITY_EVENT_IMAGES) {
    return error(`Up to ${MAX_COMMUNITY_EVENT_IMAGES} images`, 400)
  }
  const problem = [...(flyer ? [flyer] : []), ...images]
    .map(fileProblem)
    .find(Boolean)
  if (problem) return error(problem, 415)

  const folder = `community-${crypto.randomUUID()}`
  const [flyerUrl, imageUrls] = await Promise.all([
    flyer ? communityEventFiles.put(folder, flyer) : null,
    Promise.all(images.map((file) => communityEventFiles.put(folder, file))),
  ])
  const storedImages = imageUrls.map(({ url }, i) => ({
    url,
    isAiGenerated: aiFlags.data[i] === 'true',
  }))
  await createCommunityEvent({
    db: getDb(),
    fields: fields.data,
    flyerUrl: flyerUrl?.url ?? null,
    images: storedImages,
  })
  // After the response: the submitter needn't wait on the admins' email.
  cfWaitUntil(
    notifyAdminsOfCommunityEvent({
      event: fields.data,
      hasFlyer: Boolean(flyer),
      images: storedImages,
    }),
  )
  return Response.json({ ok: true })
}
