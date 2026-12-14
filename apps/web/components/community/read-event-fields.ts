import type { CommunityEventCost, CommunityTown } from '@app/db'
import { type Recurrence, RECURRENCES } from '@app/utils'

const TOWNS: readonly CommunityTown[] = ['mancos', 'dolores']
const COSTS: readonly CommunityEventCost[] = ['free', 'donation', 'paid']

/** An event's details as `EventFields` edits them. */
export type EventFieldValues = {
  town: CommunityTown
  name: string
  host: string
  date: string
  recurrence: Recurrence | null
  recurrenceUntil: string | null
  startTime: string
  endTime: string | null
  venue: string | null
  description: string
  cost: CommunityEventCost
  costDetails: string | null
  registrationUrl: string | null
  contactEmail: string
  contactPhone: string
}

/** A form field's text, or null when it's empty. */
function text(form: FormData, name: string): string | null {
  const value = form.get(name)
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function oneOf<T extends string>(
  value: string | null,
  options: readonly T[],
): T | null {
  return options.find((option) => option === value) ?? null
}

/**
 * Reads what `EventFields` rendered into a form. `null` when the town or
 * cost wasn't picked (the browser's `required` normally stops that); the
 * server checks everything else.
 */
export function readEventFields(form: FormData): EventFieldValues | null {
  const town = oneOf(text(form, 'town'), TOWNS)
  const cost = oneOf(text(form, 'cost'), COSTS)
  if (!town || !cost) return null
  const recurrence = oneOf(text(form, 'repeat'), RECURRENCES)
  return {
    town,
    name: text(form, 'name') ?? '',
    host: text(form, 'host') ?? '',
    date: text(form, 'date') ?? '',
    recurrence,
    recurrenceUntil: recurrence ? text(form, 'recurrenceUntil') : null,
    startTime: text(form, 'startTime') ?? '',
    endTime: text(form, 'endTime'),
    venue: text(form, 'venue'),
    description: text(form, 'description') ?? '',
    cost,
    costDetails: cost === 'free' ? null : text(form, 'costDetails'),
    registrationUrl: text(form, 'registrationUrl'),
    contactEmail: text(form, 'contactEmail') ?? '',
    contactPhone: text(form, 'contactPhone') ?? '',
  }
}
