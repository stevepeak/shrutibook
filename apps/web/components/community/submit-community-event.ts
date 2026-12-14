import { z } from 'zod'

const responseSchema = z.object({ error: z.string().optional() })

/** A form field's text, or null when it's empty. */
function text(form: FormData, name: string): string | null {
  const value = form.get(name)
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

/**
 * Posts the "submit an event" form to `/api/community-events` as one
 * multipart request: the fields as JSON, the flyer, and each social image
 * with whether it's AI-generated.
 */
export async function submitCommunityEvent(args: {
  form: FormData
  town: string
  cost: string
  recurrence: string | null
  flyer: File | null
  images: { file: File; isAiGenerated: boolean }[]
  captchaToken: string | null
}): Promise<{ ok: true } | { error: string }> {
  const { form } = args
  const body = new FormData()
  body.append(
    'event',
    JSON.stringify({
      town: args.town,
      name: text(form, 'name'),
      host: text(form, 'host'),
      date: text(form, 'date'),
      recurrence: args.recurrence,
      recurrenceUntil: args.recurrence ? text(form, 'recurrenceUntil') : null,
      startTime: text(form, 'startTime'),
      endTime: text(form, 'endTime'),
      venue: text(form, 'venue'),
      description: text(form, 'description'),
      cost: args.cost,
      costDetails: args.cost === 'free' ? null : text(form, 'costDetails'),
      registrationUrl: text(form, 'registrationUrl'),
      contactEmail: text(form, 'contactEmail'),
      contactPhone: text(form, 'contactPhone'),
    }),
  )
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
