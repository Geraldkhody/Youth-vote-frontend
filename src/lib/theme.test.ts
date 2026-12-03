import { afterEach, describe, expect, it } from 'vitest'
import { watchSystemTheme } from './theme'

// A minimal mock of MediaQueryList: enough for watchSystemTheme to read the
// initial match state, register a change listener, and fire it later.
function createMockMedia(initialMatches: boolean) {
  let listener: ((event: MediaQueryListEvent) => void) | undefined
  const media = {
    matches: initialMatches,
    addEventListener: (_type: 'change', handler: (event: MediaQueryListEvent) => void) => {
      listener = handler
    },
    removeEventListener: () => {
      listener = undefined
    },
  } as unknown as MediaQueryList

  return {
    media,
    fireChange(matches: boolean) {
      listener?.({ matches } as MediaQueryListEvent)
    },
  }
}

describe('watchSystemTheme', () => {
  afterEach(() => {
    document.documentElement.classList.remove('dark')
  })

  it('sets the dark class immediately when the system prefers dark', () => {
    const { media } = createMockMedia(true)
    watchSystemTheme(media)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('does not set the dark class when the system prefers light', () => {
    const { media } = createMockMedia(false)
    watchSystemTheme(media)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('adds the dark class when the system setting changes to dark', () => {
    const { media, fireChange } = createMockMedia(false)
    watchSystemTheme(media)
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    fireChange(true)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('removes the dark class when the system setting changes back to light', () => {
    const { media, fireChange } = createMockMedia(true)
    watchSystemTheme(media)
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    fireChange(false)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
