import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge, type Status } from './StatusBadge'

const KNOWN_STATUSES: Status[] = [
  'pending', 'approved', 'rejected', 'active', 'inactive', 'paid', 'unpaid',
  'refunded', 'success', 'failed', 'cancelled', 'open', 'closed', 'paused', 'tied',
]

describe('StatusBadge', () => {
  it.each(KNOWN_STATUSES)('renders an icon and text for status "%s"', (status) => {
    const { container } = render(<StatusBadge status={status} />)
    expect(container.querySelector('svg')).toBeInTheDocument()
    expect(container.textContent).not.toBe('')
  })

  it('renders an unknown status as a neutral badge with the raw text', () => {
    render(<StatusBadge status="some-unknown-status" />)
    const badge = screen.getByText('some-unknown-status')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveAttribute('data-variant', 'outline')
    expect(badge.querySelector('svg')).not.toBeInTheDocument()
  })
})
