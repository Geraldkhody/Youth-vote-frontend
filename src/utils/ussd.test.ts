import { describe, expect, it } from 'vitest'
import { ussdTelLink } from './ussd'

describe('ussdTelLink', () => {
  it('percent-encodes * and # for a tel: link', () => {
    expect(ussdTelLink('*713*7732#')).toBe('tel:%2A713%2A7732%23')
  })
})
