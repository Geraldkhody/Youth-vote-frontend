import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { NomineesPage } from './NomineesPage'
import * as client from '../../api/client'

vi.mock('../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../api/client')
  return { ...actual, getCategories: vi.fn(), getNominees: vi.fn(), getVotingStatus: vi.fn() }
})

const mockedGetCategories = client.getCategories as ReturnType<typeof vi.fn>
const mockedGetNominees = client.getNominees as ReturnType<typeof vi.fn>
const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetCategories.mockReset()
  mockedGetNominees.mockReset()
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
      <NomineesPage />
    </MemoryRouter>,
  )
}

describe('NomineesPage', () => {
  it('shows the voting banner', async () => {
    mockedGetCategories.mockResolvedValue([])
    renderPage()
    expect(await screen.findByRole('status')).toHaveTextContent(/voting is open/i)
  })

  it('copies the nominee code and shows a "Copied" confirmation', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
    ])
    mockedGetNominees.mockResolvedValue([{ id: 10, code: 'F65', full_name: 'Test Nominee', category_id: 1 }])

    const user = userEvent.setup()
    // userEvent.setup() installs its own clipboard stub on navigator.clipboard,
    // so our mock has to be installed after that, not before.
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    renderPage()

    await user.click(await screen.findByRole('button', { name: /fashionable/i }))
    const copyButton = await screen.findByRole('button', { name: /copy code f65/i })
    await user.click(copyButton)

    expect(writeText).toHaveBeenCalledWith('F65')
    expect(await screen.findByRole('button', { name: /^copied$/i })).toBeInTheDocument()
  })
})
