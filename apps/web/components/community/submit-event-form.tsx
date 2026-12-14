'use client'

import { type Recurrence, recurrenceLabel } from '@app/utils'
import { ImagePlus, Loader2, X } from 'lucide-react'
import Link from 'next/link'
import { type FormEvent, type ReactElement, useRef, useState } from 'react'

import { siteInputClass } from '@/components/band-site/styles'
import { Turnstile, type TurnstileHandle } from '@/app/components/turnstile'

import { Choice } from './choice'
import { Field, fieldHintClass, fieldLabelClass } from './field'
import { COMING_SOON_TOWNS } from './format'
import { submitCommunityEvent } from './submit-community-event'

/** Mirrors `MAX_COMMUNITY_EVENT_IMAGES` in `@app/api`. */
const MAX_IMAGES = 6
/** Before a date is picked; after, the options name its weekday. */
const REPEAT_LABELS: Record<Recurrence, string> = {
  weekly: 'Every week',
  biweekly: 'Every other week',
  monthly: 'Monthly',
}
const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

type Town = 'mancos' | 'dolores'
type Cost = 'free' | 'donation' | 'paid'
type Repeat = 'once' | Recurrence
type SocialImage = {
  readonly file: File
  readonly previewUrl: string
  /** `null` until the submitter answers — there's no default. */
  readonly isAiGenerated: boolean | null
}

type SubmitEventFormProps = {
  /** `null` when Turnstile is off (dev without keys). */
  readonly turnstileSiteKey: string | null
}

/** The public "submit an event" form for the Mancos & Dolores calendar. */
export function SubmitEventForm({
  turnstileSiteKey,
}: SubmitEventFormProps): ReactElement {
  const [town, setTown] = useState<Town | null>(null)
  const [cost, setCost] = useState<Cost | null>(null)
  const [date, setDate] = useState('')
  const [repeat, setRepeat] = useState<Repeat>('once')
  const [flyer, setFlyer] = useState<File | null>(null)
  const [images, setImages] = useState<SocialImage[]>([])
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSent, setIsSent] = useState(false)
  const turnstileRef = useRef<TurnstileHandle>(null)

  const isMissingAiAnswer = images.some((i) => i.isAiGenerated === null)

  function addImages(files: FileList | null): void {
    const added = Array.from(files ?? []).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
      isAiGenerated: null,
    }))
    setImages((current) => [...current, ...added].slice(0, MAX_IMAGES))
  }

  function updateImage(index: number, isAiGenerated: boolean): void {
    setImages((current) =>
      current.map((image, i) =>
        i === index ? { ...image, isAiGenerated } : image,
      ),
    )
  }

  function removeImage(index: number): void {
    setImages((current) => {
      const removed = current[index]
      if (removed) URL.revokeObjectURL(removed.previewUrl)
      return current.filter((_, i) => i !== index)
    })
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault()
    if (!town || !cost || isMissingAiAnswer) return
    setError(null)
    setIsSending(true)
    const result = await submitCommunityEvent({
      form: new FormData(e.currentTarget),
      town,
      cost,
      recurrence: repeat === 'once' ? null : repeat,
      flyer,
      images: images.map((image) => ({
        file: image.file,
        isAiGenerated: image.isAiGenerated === true,
      })),
      captchaToken,
    })
    turnstileRef.current?.reset()
    setIsSending(false)
    if ('error' in result) {
      setError(result.error)
      return
    }
    setIsSent(true)
    window.scrollTo({ top: 0 })
  }

  if (isSent) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Thanks — we got it!</h2>
        <p className="text-sm text-muted-foreground">
          Your event will show on the community calendar once it&apos;s been
          reviewed.
        </p>
        <Link
          href="/community"
          className="text-sm font-medium text-primary hover:text-primary-hover"
        >
          See upcoming events →
        </Link>
      </div>
    )
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-6"
    >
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
          required
          maxLength={200}
          className={siteInputClass}
        />
      </Field>

      <Field label="Who is hosting?">
        <input
          name="host"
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
            required
            className={siteInputClass}
          />
        </Field>
        <Field label="Ends (optional)">
          <input name="endTime" type="time" className={siteInputClass} />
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
              min={date || undefined}
              className={siteInputClass}
            />
          </Field>
        ) : null}
      </div>

      <Field label="Venue or address (optional)">
        <input name="venue" maxLength={200} className={siteInputClass} />
      </Field>

      <Field label="Description">
        <textarea
          name="description"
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
          type="url"
          placeholder="https://"
          className={siteInputClass}
        />
      </Field>

      <Field label="Flyer (optional)" hint="An image, up to 10 MB.">
        <input
          type="file"
          accept={IMAGE_TYPES}
          onChange={(e) => setFlyer(e.target.files?.[0] ?? null)}
          className="text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-input file:bg-card file:px-3 file:py-1.5 file:text-sm file:text-foreground"
        />
      </Field>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className={fieldLabelClass}>
            Images for social media (optional)
          </span>
          <p className={fieldHintClass}>
            Up to {MAX_IMAGES} images we can use when posting your event. Tell
            us whether each one is AI-generated —{' '}
            <strong className="font-medium text-foreground">
              some accounts do not post AI-generated images.
            </strong>
          </p>
        </div>
        {images.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {images.map((image, index) => (
              <li
                key={image.previewUrl}
                className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
              >
                <img
                  src={image.previewUrl}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="truncate text-sm">{image.file.name}</span>
                  <Choice
                    name={`ai-${index}`}
                    value={
                      image.isAiGenerated === null
                        ? null
                        : image.isAiGenerated
                          ? 'ai'
                          : 'not-ai'
                    }
                    onChange={(value) => updateImage(index, value === 'ai')}
                    options={[
                      { value: 'not-ai', label: 'Not AI-generated' },
                      { value: 'ai', label: 'AI-generated' },
                    ]}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  aria-label={`Remove ${image.file.name}`}
                  className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {images.length < MAX_IMAGES ? (
          <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-md border border-dashed border-input px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            Add images
            <input
              type="file"
              accept={IMAGE_TYPES}
              multiple
              className="sr-only"
              onChange={(e) => {
                addImages(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
        ) : null}
      </section>

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Your email">
            <input
              name="contactEmail"
              type="email"
              required
              maxLength={320}
              autoComplete="email"
              className={siteInputClass}
            />
          </Field>
          <Field label="Your phone">
            <input
              name="contactPhone"
              type="tel"
              required
              maxLength={50}
              autoComplete="tel"
              className={siteInputClass}
            />
          </Field>
        </div>
        <p className={fieldHintClass}>
          So we can reach you about this event — never shown publicly.
        </p>
      </div>

      {turnstileSiteKey ? (
        <Turnstile
          ref={turnstileRef}
          siteKey={turnstileSiteKey}
          onToken={setCaptchaToken}
        />
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {isMissingAiAnswer ? (
        <p className="text-sm text-muted-foreground">
          Say whether each image is AI-generated to submit.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSending || isMissingAiAnswer}
        className="inline-flex w-fit items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
      >
        {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Submit event
      </button>
    </form>
  )
}
