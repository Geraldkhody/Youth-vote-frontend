import { describe, expect, it } from 'vitest'
import { formatGmt, isoToDatetimeLocal, datetimeLocalToIso } from './formatDateTime'

describe('formatGmt', () => {
  it('renders with an explicit GMT label', () => {
    expect(formatGmt('2026-11-30T23:59:00Z')).toMatch(/GMT$/)
  })

  it('is not shifted by the browser timezone', () => {
    // formatGmt always passes timeZone: 'UTC' explicitly, so it reads the
    // same wall-clock time no matter what timezone the test runner's `TZ`
    // environment variable (see package.json's "test" script) is set to.
    expect(formatGmt('2026-11-30T23:59:00Z')).toContain('30 Nov 2026, 23:59')
  })

  it('returns an em dash for a missing date', () => {
    expect(formatGmt(null)).toBe('—')
  })
})

describe('isoToDatetimeLocal / datetimeLocalToIso', () => {
  it('round-trips without shifting the value', () => {
    const iso = '2026-11-30T23:59:00Z'
    const local = isoToDatetimeLocal(iso)
    expect(local).toBe('2026-11-30T23:59')
    expect(datetimeLocalToIso(local)).toBe('2026-11-30T23:59:00')
  })
})
