import { z } from 'zod'

import { cfVar } from './cf-env'

const SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify'

const siteverifySchema = z.object({ success: z.boolean() })

/**
 * Checks a Turnstile token from a public form outside Better Auth (which
 * checks its own). Passes when Turnstile is off — no site key or secret, as
 * `turnstileSiteKey()` reports — since the form then has no widget either.
 */
export async function verifyTurnstile(args: {
  token: string | null
  ip: string | null
}): Promise<boolean> {
  const secret = cfVar('TURNSTILE_SECRET_KEY')
  if (!secret || !cfVar('TURNSTILE_SITE_KEY')) return true
  if (!args.token) return false
  const body = new FormData()
  body.append('secret', secret)
  body.append('response', args.token)
  if (args.ip) body.append('remoteip', args.ip)
  const res = await fetch(SITEVERIFY_URL, { method: 'POST', body })
  return siteverifySchema.parse(await res.json()).success
}
