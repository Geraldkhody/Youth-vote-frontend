import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GmtTime } from './GmtTime'

describe('GmtTime', () => {
  it('formats a known ISO string with the GMT label, regardless of the system timezone', () => {
    render(<GmtTime iso="2026-03-05T14:30:00Z" />)
    expect(screen.getByText('5 Mar 2026, 14:30 GMT')).toBeInTheDocument()
  })

  it('renders a dash for invalid input', () => {
    render(<GmtTime iso="not-a-date" />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('renders a dash for null', () => {
    render(<GmtTime iso={null} />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('puts the full ISO string in the title attribute', () => {
    render(<GmtTime iso="2026-03-05T14:30:00Z" />)
    expect(screen.getByText('5 Mar 2026, 14:30 GMT')).toHaveAttribute('title', '2026-03-05T14:30:00Z')
  })
})
