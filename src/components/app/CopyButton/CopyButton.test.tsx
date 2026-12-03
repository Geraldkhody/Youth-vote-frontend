import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { CopyButton } from './CopyButton'

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('CopyButton', () => {
  it('shows "Copied" then resets to the idle label', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    })

    render(<CopyButton text="B47" />)
    const button = screen.getByRole('button')
    expect(button).toHaveTextContent('Copy')

    await user.click(button)
    await waitFor(() => expect(button).toHaveTextContent('Copied'))

    vi.advanceTimersByTime(2000)
    await waitFor(() => expect(button).toHaveTextContent('Copy'))
    expect(button).not.toHaveTextContent('Copied')
  })

  it('shows "Copy failed" when the clipboard rejects', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('nope')) },
      configurable: true,
    })

    render(<CopyButton text="B47" />)
    const button = screen.getByRole('button')

    await user.click(button)
    await waitFor(() => expect(button).toHaveTextContent('Copy failed'))
  })
})
