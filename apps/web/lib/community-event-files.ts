import { defineR2Upload } from './r2-upload'

/**
 * Flyers and social-media images sent with a community event submission.
 * They live in the MEDIA bucket under `community-<uuid>/<uuid>` (one folder
 * per submission) and are served by `/api/community-event-files/…` — to
 * anyone once the event is approved, to admins before.
 */
export const communityEventFiles = defineR2Upload({
  binding: 'MEDIA',
  urlPrefix: '/api/community-event-files/',
  maxBytes: 10 * 1024 * 1024,
  // No SVG: it's served from our origin, and SVG can carry script.
  contentTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
  typesLabel: 'a PNG, JPEG, WebP or GIF image',
})
