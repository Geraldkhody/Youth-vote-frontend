import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { FaqPage } from './FaqPage'
import * as client from '../../api/client'
import { axe } from '../../test/axe'

vi.mock('../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../api/client')
  return { ...actual, getVotingStatus: vi.fn() }
})

const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetVotingStatus.mockReset().mockResolvedValue({
    state: 'open',
    is_open: true,
    vote_fee_pesewas: 100,
    vote_fee_display: 'GH₵1.00',
    voting_opens_at: '2026-11-25T00:00:00Z',
    voting_closes_at: '2026-11-30T23:59:00Z',
  })
})

function renderPage() {
  return render(
    <MemoryRouter>
      <FaqPage />
    </MemoryRouter>,
  )
}

describe('FaqPage', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderPage()

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
