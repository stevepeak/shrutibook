import { Section, Text } from '@react-email/components'

import { EmailLayout } from '../components/email-layout'
import { ActionLink, Heading, Paragraph } from '../components/primitives'
import { color } from '../theme'

export interface CommunityEventSubmittedEmailProps {
  name: string
  /** e.g. "Mancos". */
  town: string
  host: string
  /** Already formatted, e.g. "Every Thursday from December 17, 2026 · 7pm". */
  when: string
  venue: string | null
  /** e.g. "Free", "Donation · $10 suggested", "$15". */
  cost: string
  description: string
  registrationUrl: string | null
  contactEmail: string
  contactPhone: string
  hasFlyer: boolean
  imageCount: number
  aiImageCount: number
  /** The admin review queue. */
  reviewUrl: string
}

/** Subject lines can't carry line breaks; the event name is user text. */
export function communityEventSubmittedSubject(args: {
  name: string
  town: string
}): string {
  const name = args.name.replaceAll(/\s+/g, ' ').trim()
  return `New event to review: ${name} (${args.town})`
}

/** Longer descriptions are cut — the full text is in the review queue. */
const MAX_DESCRIPTION = 600

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Text
      style={{
        color: color.inkMuted,
        fontSize: '14px',
        lineHeight: '22px',
        margin: '0 0 4px',
      }}
    >
      <strong style={{ color: color.ink }}>{label}:</strong> {value}
    </Text>
  )
}

function imagesLine(args: { imageCount: number; aiImageCount: number }) {
  if (args.imageCount === 0) return 'None'
  const plural = args.imageCount === 1 ? 'image' : 'images'
  return `${args.imageCount} ${plural} (${args.aiImageCount} AI-generated)`
}

/** Tells an admin a community event was submitted and is waiting on them. */
export default function CommunityEventSubmittedEmail(
  props: CommunityEventSubmittedEmailProps,
) {
  const description =
    props.description.length > MAX_DESCRIPTION
      ? `${props.description.slice(0, MAX_DESCRIPTION)}…`
      : props.description
  return (
    <EmailLayout preview={`${props.name} in ${props.town} — ${props.when}`}>
      <Heading>New community event to review</Heading>
      <Paragraph>
        <strong>{props.name}</strong> in {props.town}, hosted by {props.host}.
      </Paragraph>
      <Section style={{ margin: '0 0 16px' }}>
        <Row label="When" value={props.when} />
        {props.venue ? <Row label="Where" value={props.venue} /> : null}
        <Row label="Cost" value={props.cost} />
        {props.registrationUrl ? (
          <Row label="Registration" value={props.registrationUrl} />
        ) : null}
        <Row label="Flyer" value={props.hasFlyer ? 'Yes' : 'No'} />
        <Row label="Social images" value={imagesLine(props)} />
        <Row
          label="Submitted by"
          value={`${props.contactEmail} · ${props.contactPhone}`}
        />
      </Section>
      <Paragraph>{description}</Paragraph>
      <ActionLink href={props.reviewUrl} label="Review event" />
    </EmailLayout>
  )
}

/** What `email dev` renders the template with. Ships in the bundle — sample data only. */
CommunityEventSubmittedEmail.PreviewProps = {
  name: 'Community kirtan',
  town: 'Mancos',
  host: 'Mancos Grange',
  when: 'Every Thursday from December 17, 2026 · 7pm–9pm',
  venue: 'The Grange Hall',
  cost: 'Donation · $10 suggested',
  description:
    'Chanting, harmonium and tea. All welcome, no experience needed.',
  registrationUrl: null,
  contactEmail: 'host@example.com',
  contactPhone: '(970) 555-0100',
  hasFlyer: true,
  imageCount: 2,
  aiImageCount: 1,
  reviewUrl: 'https://app.example.com/admin/community-events',
} satisfies CommunityEventSubmittedEmailProps
