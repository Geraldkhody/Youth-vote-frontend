import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { VotingBanner } from './VotingBanner'
import type { VotingStatus } from '../../api/client'

function status(overrides: Partial<VotingStatus>): VotingStatus {
  return {
    state: 'open',
    is_open: true,
    vote_fee_pesewas: 100,
    vote_fee_display: 'GH₵1.00',
    voting_opens_at: '2026-11-25T00:00:00Z',
    voting_closes_at: '2026-11-30T23:59:00Z',
    ...overrides,
  }
}

describe('VotingBanner', () => {
  it('shows a neutral line while loading', () => {
    render(<VotingBanner status={null} loading error={null} />)
    expect(screen.getByRole('status')).toHaveTextContent(/checking voting status/i)
  })

  it('shows a neutral line on error, never a wrong state', () => {
    render(<VotingBanner status={null} loading={false} error="network error" />)
    expect(screen.getByRole('status')).toHaveTextContent(/unavailable/i)
  })

  it('shows the not_scheduled message', () => {
    render(<VotingBanner status={status({ state: 'not_scheduled' })} loading={false} error={null} />)
    expect(screen.getByRole('status')).toHaveTextContent(/voting dates will be announced soon/i)
  })

  it('shows the upcoming message with the GMT opening date', () => {
    render(<VotingBanner status={status({ state: 'upcoming' })} loading={false} error={null} />)
    expect(screen.getByRole('status')).toHaveTextContent(/voting opens on/i)
    expect(screen.getByRole('status')).toHaveTextContent(/GMT/)
  })

  it('shows the open message with the GMT closing date', () => {
    render(<VotingBanner status={status({ state: 'open' })} loading={false} error={null} />)
    expect(screen.getByRole('status')).toHaveTextContent(/voting is open/i)
    expect(screen.getByRole('status')).toHaveTextContent(/GMT/)
  })

  it('shows the paused message', () => {
    render(<VotingBanner status={status({ state: 'paused' })} loading={false} error={null} />)
    expect(screen.getByRole('status')).toHaveTextContent(/temporarily paused/i)
  })

  it('shows the closed message', () => {
    render(<VotingBanner status={status({ state: 'closed' })} loading={false} error={null} />)
    expect(screen.getByRole('status')).toHaveTextContent(/voting has closed/i)
  })
})
