import { headers } from 'next/headers'
import { cache } from 'react'

import { getAuth } from './auth'

/**
 * This request's Better Auth session, for Server Components. Cached per
 * render, so the app layout, the page and its `generateMetadata` share one
 * read instead of each checking the session again. Route handlers read
 * `req.headers` instead (`readSessionUser`).
 */
export const getRequestSession = cache(async () => {
  return await getAuth().api.getSession({ headers: await headers() })
})
