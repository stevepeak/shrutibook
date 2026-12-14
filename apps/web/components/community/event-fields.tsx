'use client'

import { type Recurrence, recurrenceLabel } from '@app/utils'
import { type ReactElement, useState } from 'react'

import { siteInputClass } from '@/components/band-site/styles'

import { Choice } from './choice'
import { Field, fieldHintClass } from './field'
import { COMING_SOON_TOWNS } from './format'
import type { EventFieldValues } from './read-event-fields'

/** Before a date is picked; after, the options name its weekday. */
const REPEAT_LABELS: Record<Recurrence, string> = {
  weekly: 'Every week',
  biweekly: 'Every other week',
  monthly: 'Monthly',
}

type Repeat = 'once' | Recurrence

type EventFieldsProps = {
  /** What to start from, when editing; empty for a new event. */
  readonly initial?: EventFieldValues
  /** An admin editing someone else's event: the contact labels say so. */
  readonly isAdmin?: boolean
}

/**
 * An event's details as named form inputs — the public submit form and the
 * admin's edit form both render these; `readEventFields` reads them back.
 */
export function EventFields({
  initial,
  isAdmin = false,
}: EventFieldsProps): ReactElement {
  const [town, setTown] = useState(initial?.town ?? null)
  const [cost, setCost] = useState(initial?.cost ?? null)
  const [date, setDate] = useState(initial?.date ?? '')
  const [repeat, setRepeat] = useState<Repeat>(initial?.recurrence ?? 'once')

  return (
    <>
      <Field label="Where is it?">
        <Choice
          name="town"
          value={town}
          onChange={setTown}
          options={[
            { value: 'mancos', label: 'Mancos' },
            { value: 'dolores', label: 'Dolores' },
          ]}
          comingSoon={COMING_SOON_TOWNS}
        />
      </Field>

      <Field label="Event name">
        <input
          name="name"
          defaultValue={initial?.name}
          required
          maxLength={200}
          className={siteInputClass}
        />
      </Field>

      <Field label="Who is hosting?">
        <input
          name="host"
          defaultValue={initial?.host}
          required
          maxLength={200}
          className={siteInputClass}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Date">
          <input
            name="date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={siteInputClass}
          />
        </Field>
        <Field label="Starts">
          <input
            name="startTime"
            type="time"
            defaultValue={initial?.startTime}
            required
            className={siteInputClass}
          />
        </Field>
        <Field label="Ends (optional)">
          <input
            name="endTime"
            type="time"
            defaultValue={initial?.endTime ?? undefined}
            className={siteInputClass}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-2">
        <Field label="Repeats">
          <Choice
            name="repeat"
            value={repeat}
            onChange={setRepeat}
            options={[
              { value: 'once', label: 'Doesn’t repeat' },
              ...(['weekly', 'biweekly', 'monthly'] as const).map(
                (recurrence) => ({
                  value: recurrence,
                  label: date
                    ? recurrenceLabel({ date, recurrence })
                    : REPEAT_LABELS[recurrence],
                }),
              ),
            ]}
          />
        </Field>
        {repeat !== 'once' ? (
          <Field
            label="Last date (optional)"
            hint="Leave empty if it keeps going."
          >
            <input
              name="recurrenceUntil"
              type="date"
              defaultValue={initial?.recurrenceUntil ?? undefined}
              min={date || undefined}
              className={siteInputClass}
            />
          </Field>
        ) : null}
      </div>

      <Field label="Venue or address (optional)">
        <input
          name="venue"
          defaultValue={initial?.venue ?? undefined}
          maxLength={200}
          className={siteInputClass}
        />
      </Field>

      <Field label="Description">
        <textarea
          name="description"
          defaultValue={initial?.description}
          required
          maxLength={5000}
          rows={5}
          className={siteInputClass}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <Field label="Cost">
          <Choice
            name="cost"
            value={cost}
            onChange={setCost}
            options={[
              { value: 'free', label: 'Free' },
              { value: 'donation', label: 'Donation' },
              { value: 'paid', label: '$' },
            ]}
          />
        </Field>
        {cost === 'paid' || cost === 'donation' ? (
          <input
            name="costDetails"
            defaultValue={initial?.costDetails ?? undefined}
            required={cost === 'paid'}
            maxLength={200}
            placeholder={
              cost === 'paid'
                ? 'e.g. $15, or $10–20 sliding scale'
                : 'Suggested donation (optional)'
            }
            aria-label="Cost details"
            className={siteInputClass}
          />
        ) : null}
      </div>

      <Field label="Registration link (optional)">
        <input
          name="registrationUrl"
          defaultValue={initial?.registrationUrl ?? undefined}
          type="url"
          placeholder="https://"
          className={siteInputClass}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={isAdmin ? 'Contact email' : 'Your email'}>
            <input
              name="contactEmail"
              defaultValue={initial?.contactEmail}
              type="email"
              required
              maxLength={320}
              autoComplete="email"
              className={siteInputClass}
            />
          </Field>
          <Field label={isAdmin ? 'Contact phone' : 'Your phone'}>
            <input
              name="contactPhone"
              defaultValue={initial?.contactPhone}
              type="tel"
              required
              maxLength={50}
              autoComplete="tel"
              className={siteInputClass}
            />
          </Field>
        </div>
        <p className={fieldHintClass}>
          {isAdmin
            ? 'The submitter’s — never shown publicly.'
            : 'So we can reach you about this event — never shown publicly.'}
        </p>
      </div>
    </>
  )
}
