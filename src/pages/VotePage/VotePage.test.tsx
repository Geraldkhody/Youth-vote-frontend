import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { VotePage } from './VotePage'
import * as client from '../../api/client'
import { axe } from '../../test/axe'

vi.mock('../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../api/client')
  return { ...actual, getVotingStatus: vi.fn(), getCategories: vi.fn(), getNominees: vi.fn() }
})

const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>
const mockedGetCategories = client.getCategories as ReturnType<typeof vi.fn>
const mockedGetNominees = client.getNominees as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetVotingStatus.mockReset()
  mockedGetCategories.mockReset()
  mockedGetNominees.mockReset()
  mockedGetVotingStatus.mockResolvedValue({
    state: 'open',
    is_open: true,
    vote_fee_pesewas: 100,
    vote_fee_display: 'GH₵1.00',
    voting_opens_at: '2026-11-25T00:00:00Z',
    voting_closes_at: '2026-11-30T23:59:00Z',
  })
  mockedGetCategories.mockResolvedValue([
    { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
  ])
  mockedGetNominees.mockResolvedValue([{ id: 10, code: 'F65', full_name: 'Test Nominee', category_id: 1 }])
})

function renderVotePage() {
  return render(
    <MemoryRouter>
      <VotePage />
    </MemoryRouter>,
  )
}

describe('VotePage', () => {
  it('shows the live fee from the API, not a hard-coded amount', async () => {
    renderVotePage()
    expect(await screen.findByText(/GH₵1\.00/)).toBeInTheDocument()
  })

  it('shows the nominee and category for a valid code', async () => {
    const user = userEvent.setup()
    renderVotePage()

    await screen.findByText(/GH₵1\.00/)
    await user.type(screen.getByLabelText(/nominee code/i), 'F65')
    await user.click(screen.getByRole('button', { name: /check code/i }))

    expect(await screen.findByText(/Test Nominee/)).toBeInTheDocument()
    expect(screen.getByText(/Fashionable/)).toBeInTheDocument()
  })

  it('shows a not-found message for an unknown code', async () => {
    const user = userEvent.setup()
    renderVotePage()

    await screen.findByText(/GH₵1\.00/)
    await user.type(screen.getByLabelText(/nominee code/i), 'ZZ99')
    await user.click(screen.getByRole('button', { name: /check code/i }))

    expect(await screen.findByText(/no nominee found/i)).toBeInTheDocument()
  })

  it('has no vote or payment button anywhere on the page', async () => {
    renderVotePage()
    await screen.findByText(/GH₵1\.00/)

    const buttons = screen.getAllByRole('button').map((b) => b.textContent?.toLowerCase() ?? '')
    expect(buttons.some((text) => text.includes('vote') && !text.includes('voting'))).toBe(false)
    expect(buttons.some((text) => text.includes('pay'))).toBe(false)
  })

  it('has no accessibility violations with a nominee found', async () => {
    const user = userEvent.setup()
    const { container } = renderVotePage()

    await screen.findByText(/GH₵1\.00/)
    await user.type(screen.getByLabelText(/nominee code/i), 'F65')
    await user.click(screen.getByRole('button', { name: /check code/i }))

    await screen.findByText(/Test Nominee/)
    expect(await axe(container)).toHaveNoViolations()
  })
})
