'use client'

import { ImagePlus, Loader2, X } from 'lucide-react'
import Link from 'next/link'
import { type FormEvent, type ReactElement, useRef, useState } from 'react'

import { Turnstile, type TurnstileHandle } from '@/app/components/turnstile'

import { Choice } from './choice'
import { EventFields } from './event-fields'
import { Field, fieldHintClass, fieldLabelClass } from './field'
import { readEventFields } from './read-event-fields'
import { submitCommunityEvent } from './submit-community-event'

/** Mirrors `MAX_COMMUNITY_EVENT_IMAGES` in `@app/api`. */
const MAX_IMAGES = 6
const IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif'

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
    const event = readEventFields(new FormData(e.currentTarget))
    if (!event || isMissingAiAnswer) return
    setError(null)
    setIsSending(true)
    const result = await submitCommunityEvent({
      event,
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
      <EventFields />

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
