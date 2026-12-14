import { describe, expect, test } from 'bun:test'

import { nextOccurrence, recurrenceLabel, weekOfMonth } from './recurrence'

// 2026-12-17 is a Thursday — the 3rd of December 2026.
const thursday = '2026-12-17'

describe('recurrenceLabel', () => {
  test('names the weekday', () => {
    expect(recurrenceLabel({ date: thursday, recurrence: 'weekly' })).toBe(
      'Every Thursday',
    )
    expect(recurrenceLabel({ date: thursday, recurrence: 'biweekly' })).toBe(
      'Every other Thursday',
    )
    expect(recurrenceLabel({ date: thursday, recurrence: 'monthly' })).toBe(
      '3rd Thursday of the month',
    )
  })

  test('a 5th weekday repeats as the last', () => {
    expect(weekOfMonth('2026-12-31')).toBe(-1)
    expect(recurrenceLabel({ date: '2026-12-31', recurrence: 'monthly' })).toBe(
      'Last Thursday of the month',
    )
  })
})

describe('nextOccurrence', () => {
  const base = { date: thursday, until: null }

  test('a one-off is its date, until it has passed', () => {
    expect(
      nextOccurrence({ ...base, recurrence: null, from: '2026-12-01' }),
    ).toBe(thursday)
    expect(
      nextOccurrence({ ...base, recurrence: null, from: '2026-12-18' }),
    ).toBeNull()
  })

  test('weekly and every other week', () => {
    expect(
      nextOccurrence({ ...base, recurrence: 'weekly', from: '2026-12-18' }),
    ).toBe('2026-12-24')
    expect(
      nextOccurrence({ ...base, recurrence: 'weekly', from: '2026-12-24' }),
    ).toBe('2026-12-24')
    expect(
      nextOccurrence({ ...base, recurrence: 'biweekly', from: '2026-12-18' }),
    ).toBe('2026-12-31')
  })

  test('monthly keeps the weekday of the month', () => {
    expect(
      nextOccurrence({ ...base, recurrence: 'monthly', from: '2026-12-18' }),
    ).toBe('2027-01-21')
    expect(
      nextOccurrence({
        date: '2026-12-31',
        until: null,
        recurrence: 'monthly',
        from: '2027-01-01',
      }),
    ).toBe('2027-01-28')
  })

  test('stops after its end date', () => {
    expect(
      nextOccurrence({
        date: thursday,
        until: '2026-12-30',
        recurrence: 'weekly',
        from: '2026-12-25',
      }),
    ).toBeNull()
  })
})
