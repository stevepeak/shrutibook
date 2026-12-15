import { createDb, type DB } from '@app/db'

import { cfEnv } from './cf-env'

/** One Drizzle handle per D1 binding, so `getAuth()` can reuse its instance. */
const dbByBinding = new WeakMap<D1Database, DB>()

/**
 * The app's D1 database for this request. D1 is a binding, only available
 * inside a request — never call this at module scope.
 */
export function getDb(): DB {
  const d1 = cfEnv().DB
  if (!d1) {
    throw new Error(
      'DB (D1) binding is not available. Run via `next dev` (OpenNext dev proxy) or deploy to Workers, and run `bun run db:migrate:local` first.',
    )
  }
  let db = dbByBinding.get(d1)
  if (!db) {
    db = createDb(d1)
    dbByBinding.set(d1, db)
  }
  return db
}
