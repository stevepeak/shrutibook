import { renderCommunityEventSubmittedEmail } from '@app/email'
import { recurrenceLabel, type Recurrence } from '@app/utils'

import {
  formatCost,
  formatTimeRange,
  TOWN_LABELS,
} from '@/components/community/format'
import { formatLongEventDate } from '@/lib/songbook/format-date'

import { sendEmail } from './email'
import { resourceUrl } from './mcp-resources'
import { reportError } from './report-error'
import { adminEmails } from './wf-access'

type SubmittedEvent = {
  town: 'mancos' | 'dolores'
  name: string
  host: string
  date: string
  recurrence: Recurrence | null
  recurrenceUntil: string | null
  startTime: string
  endTime: string | null
  venue: string | null
  description: string
  cost: 'free' | 'donation' | 'paid'
  costDetails: string | null
  registrationUrl: string | null
  contactEmail: string
  contactPhone: string
}

/** "Every Thursday from December 17, 2026 until … · 7pm–9pm". */
function whenLabel(event: SubmittedEvent): string {
  const time = formatTimeRange(event)
  if (!event.recurrence) return `${formatLongEventDate(event.date)} · ${time}`
  const repeat = recurrenceLabel({
    date: event.date,
    recurrence: event.recurrence,
  })
  const until = event.recurrenceUntil
    ? ` until ${formatLongEventDate(event.recurrenceUntil)}`
    : ''
  return `${repeat} from ${formatLongEventDate(event.date)}${until} · ${time}`
}

/**
 * Emails every admin (`WF_ADMIN_EMAILS`) that a community event is waiting
 * for review, with a link to the queue. Replies go to the submitter. Never
 * throws — a failed notice mustn't fail the submission; it's reported.
 */
export async function notifyAdminsOfCommunityEvent(args: {
  event: SubmittedEvent
  hasFlyer: boolean
  images: readonly { isAiGenerated: boolean }[]
}): Promise<void> {
  try {
    const { event } = args
    const mail = await renderCommunityEventSubmittedEmail({
      name: event.name,
      town: TOWN_LABELS[event.town],
      host: event.host,
      when: whenLabel(event),
      venue: event.venue,
      cost: formatCost(event),
      description: event.description,
      registrationUrl: event.registrationUrl,
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
      hasFlyer: args.hasFlyer,
      imageCount: args.images.length,
      aiImageCount: args.images.filter((image) => image.isAiGenerated).length,
      reviewUrl: resourceUrl('/admin/community-events'),
    })
    await Promise.all(
      adminEmails().map((to) =>
        sendEmail({ ...mail, to, replyTo: event.contactEmail }),
      ),
    )
  } catch (error) {
    reportError({ error, tags: { feature: 'community-event-email' } })
  }
}
