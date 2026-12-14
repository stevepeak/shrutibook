import { z } from 'zod'

import type { EventFieldValues } from './read-event-fields'

const responseSchema = z.object({ error: z.string().optional() })

/**
 * Posts the "submit an event" form to `/api/community-events` as one
 * multipart request: the details as JSON, the flyer, and each social image
 * with whether it's AI-generated.
 */
export async function submitCommunityEvent(args: {
  event: EventFieldValues
  flyer: File | null
  images: { file: File; isAiGenerated: boolean }[]
  captchaToken: string | null
}): Promise<{ ok: true } | { error: string }> {
  const body = new FormData()
  body.append('event', JSON.stringify(args.event))
  if (args.captchaToken) body.append('turnstileToken', args.captchaToken)
  if (args.flyer) body.append('flyer', args.flyer)
  for (const image of args.images) {
    body.append('images', image.file)
    body.append('imageAi', String(image.isAiGenerated))
  }

  const res = await fetch('/api/community-events', {
    method: 'POST',
    body,
  }).catch(() => null)
  if (!res) return { error: 'Couldn’t send — check your connection' }
  if (res.ok) return { ok: true }
  const json = responseSchema.safeParse(await res.json().catch(() => ({})))
  return { error: json.data?.error ?? 'Something went wrong — try again' }
}
