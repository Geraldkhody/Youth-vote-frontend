import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { VotingSettingsPage } from './VotingSettingsPage'
import { ToastProvider } from '../../../components/admin/Toast/Toast'
import * as client from '../../../api/client'

vi.mock('../../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../../api/client')
  return {
    ...actual,
    getVotingSettings: vi.fn(),
    getVotingStatus: vi.fn(),
    updateVotingSettings: vi.fn(),
    pauseVoting: vi.fn(),
    resumeVoting: vi.fn(),
  }
})

const mockedGetVotingSettings = client.getVotingSettings as ReturnType<typeof vi.fn>
const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>
const mockedUpdateVotingSettings = client.updateVotingSettings as ReturnType<typeof vi.fn>
const mockedPauseVoting = client.pauseVoting as ReturnType<typeof vi.fn>
const mockedResumeVoting = client.resumeVoting as ReturnType<typeof vi.fn>

const BASE_SETTINGS = {
  id: 1,
  vote_fee_pesewas: 100,
  voting_opens_at: '2026-11-25T00:00:00Z',
  voting_closes_at: '2026-11-30T23:59:00Z',
  voting_paused: false,
  updated_at: '2026-11-20T10:00:00Z',
  updated_by: 1,
}

const OPEN_STATUS = {
  state: 'open' as const,
  is_open: true,
  vote_fee_pesewas: 100,
  vote_fee_display: 'GH₵1.00',
  voting_opens_at: '2026-11-25T00:00:00Z',
  voting_closes_at: '2026-11-30T23:59:00Z',
}

beforeEach(() => {
  mockedGetVotingSettings.mockReset().mockResolvedValue(BASE_SETTINGS)
  mockedGetVotingStatus.mockReset().mockResolvedValue(OPEN_STATUS)
  mockedUpdateVotingSettings.mockReset()
  mockedPauseVoting.mockReset()
  mockedResumeVoting.mockReset()
})

function renderPage() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <VotingSettingsPage />
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('VotingSettingsPage', () => {
  it('refuses a fee of 0', async () => {
    const user = userEvent.setup()
    renderPage()
    const feeInput = await screen.findByLabelText(/vote fee/i)
    await user.clear(feeInput)
    await user.type(feeInput, '0')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(await screen.findByText(/must be greater than 0/i)).toBeInTheDocument()
    expect(mockedUpdateVotingSettings).not.toHaveBeenCalled()
  })

  it('refuses a negative fee', async () => {
    const user = userEvent.setup()
    renderPage()
    const feeInput = await screen.findByLabelText(/vote fee/i)
    await user.clear(feeInput)
    await user.type(feeInput, '-5')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/positive amount/i)
  })

  it('refuses three decimal places', async () => {
    const user = userEvent.setup()
    renderPage()
    const feeInput = await screen.findByLabelText(/vote fee/i)
    await user.clear(feeInput)
    await user.type(feeInput, '1.234')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/at most 2 decimal places/i)
  })

  it('refuses closing before opening', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    const opensInput = screen.getByLabelText(/opens at/i)
    const closesInput = screen.getByLabelText(/closes at/i)
    await user.clear(closesInput)
    await user.type(closesInput, '2026-11-20T10:00')
    await user.clear(opensInput)
    await user.type(opensInput, '2026-11-25T10:00')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(await screen.findByText(/must be after the opening time/i)).toBeInTheDocument()
  })

  it('warns that the new fee applies to new votes only when voting is open and the fee changed', async () => {
    const user = userEvent.setup()
    renderPage()
    const feeInput = await screen.findByLabelText(/vote fee/i)
    await user.clear(feeInput)
    await user.type(feeInput, '2.00')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(await screen.findByText(/applies to new votes only/i)).toBeInTheDocument()
  })

  it('requires confirmation before pausing', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    // Both the page's trigger button and the (not-yet-open) confirm
    // dialog's own button share the label "Pause voting" -- the trigger is
    // the first one in the DOM.
    const [trigger] = screen.getAllByRole('button', { name: /pause voting/i })
    await user.click(trigger)

    expect(mockedPauseVoting).not.toHaveBeenCalled()
    expect(screen.getByText(/stop immediately for everyone/i)).toBeInTheDocument()

    const confirmButtons = screen.getAllByRole('button', { name: /pause voting/i })
    await user.click(confirmButtons[confirmButtons.length - 1])
    expect(mockedPauseVoting).toHaveBeenCalledTimes(1)
  })

  it('requires confirmation before resuming', async () => {
    mockedGetVotingSettings.mockResolvedValue({ ...BASE_SETTINGS, voting_paused: true })
    mockedGetVotingStatus.mockResolvedValue({ ...OPEN_STATUS, state: 'paused', is_open: false })

    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    const [trigger] = screen.getAllByRole('button', { name: /resume voting/i })
    await user.click(trigger)

    expect(mockedResumeVoting).not.toHaveBeenCalled()

    const confirmButtons = screen.getAllByRole('button', { name: /resume voting/i })
    await user.click(confirmButtons[confirmButtons.length - 1])
    expect(mockedResumeVoting).toHaveBeenCalledTimes(1)
  })
})
