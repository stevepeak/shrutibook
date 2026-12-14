import { describe, expect, test } from 'bun:test'

import { buildCommunityCalendar } from './community-calendar'

const event = {
  id: 'e-1',
  town: 'mancos' as const,
  name: 'Barn dance, with fiddles',
  host: 'Mancos Grange',
  date: '2027-06-01',
  startTime: '19:00',
  endTime: null,
  venue: 'The Grange Hall',
  description: 'Bring shoes; dance all night.',
  cost: 'paid' as const,
  costDetails: '$15',
  registrationUrl: null,
}

describe('buildCommunityCalendar', () => {
  const ics = buildCommunityCalendar({
    events: [event],
    name: 'Mancos & Dolores community events',
    pageUrl: 'https://shrutibook.com/community',
    now: new Date('2027-01-01T00:00:00Z'),
  })
  const lines = ics.split('\r\n')

  test('is a calendar in Mountain Time', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR')
    expect(ics).toContain('TZID:America/Denver')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })

  test('each event has a stable id, local times and escaped text', () => {
    expect(lines).toContain('UID:e-1@shrutibook.com')
    expect(lines).toContain('DTSTART;TZID=America/Denver:20270601T190000')
    expect(lines).toContain('DURATION:PT2H')
    expect(lines).toContain('SUMMARY:Barn dance\\, with fiddles')
    expect(lines).toContain('LOCATION:The Grange Hall\\, Mancos\\, CO')
    expect(lines).toContain('URL:https://shrutibook.com/community')
  })

  test('an end time ends the event', () => {
    const withEnd = buildCommunityCalendar({
      events: [{ ...event, endTime: '21:30' }],
      name: 'x',
      pageUrl: 'https://shrutibook.com/community',
    })
    expect(withEnd).toContain('DTEND;TZID=America/Denver:20270601T213000')
  })

  test('long lines fold at 75 octets', () => {
    const long = buildCommunityCalendar({
      events: [{ ...event, description: 'ñ'.repeat(200) }],
      name: 'x',
      pageUrl: 'https://shrutibook.com/community',
    })
    for (const line of long.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    }
  })
})
