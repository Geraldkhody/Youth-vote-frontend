import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { VotingSettingsPage } from './VotingSettingsPage'
import { Toaster } from '@/components/ui/sonner'
import * as client from '../../../api/client'
import { ApiError } from '../../../api/client'
import { axe } from '../../../test/axe'

vi.mock('../../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../../api/client')
  return {
    ...actual,
    getVotingSettings: vi.fn(),
    getVotingStatus: vi.fn(),
    updateVotingSettings: vi.fn(),
    pauseVoting: vi.fn(),
    resumeVoting: vi.fn(),
    getNominationSettings: vi.fn(),
    updateNominationSettings: vi.fn(),
    getRankingSettings: vi.fn(),
    updateRankingSettings: vi.fn(),
  }
})

const mockedGetVotingSettings = client.getVotingSettings as ReturnType<typeof vi.fn>
const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>
const mockedUpdateVotingSettings = client.updateVotingSettings as ReturnType<typeof vi.fn>
const mockedPauseVoting = client.pauseVoting as ReturnType<typeof vi.fn>
const mockedResumeVoting = client.resumeVoting as ReturnType<typeof vi.fn>
const mockedGetNominationSettings = client.getNominationSettings as ReturnType<typeof vi.fn>
const mockedUpdateNominationSettings = client.updateNominationSettings as ReturnType<typeof vi.fn>
const mockedGetRankingSettings = client.getRankingSettings as ReturnType<typeof vi.fn>
const mockedUpdateRankingSettings = client.updateRankingSettings as ReturnType<typeof vi.fn>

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

const BASE_NOMINATION_SETTINGS = {
  nominations_closed: false,
  nominations_closes_at: null,
  state: 'open' as const,
  pending_nominations_count: 3,
}

beforeEach(() => {
  mockedGetVotingSettings.mockReset().mockResolvedValue(BASE_SETTINGS)
  mockedGetVotingStatus.mockReset().mockResolvedValue(OPEN_STATUS)
  mockedUpdateVotingSettings.mockReset()
  mockedPauseVoting.mockReset()
  mockedResumeVoting.mockReset()
  mockedGetNominationSettings.mockReset().mockResolvedValue(BASE_NOMINATION_SETTINGS)
  mockedUpdateNominationSettings.mockReset()
  mockedGetRankingSettings
    .mockReset()
    .mockResolvedValue({ rankings_visible: true, rankings_show_counts: false, rankings_show_levels: false })
  mockedUpdateRankingSettings.mockReset()
})

function renderPage() {
  return render(
    <MemoryRouter>
      <VotingSettingsPage />
      <Toaster />
    </MemoryRouter>,
  )
}

// The app's ConfirmDialog is a Radix AlertDialog: only the one that's open
// is ever mounted in the DOM, so there's at most one role="alertdialog" at
// a time. Scoping to it still avoids clashing with the page's own similarly
// -worded static text.
function openDialog(): HTMLElement {
  return screen.getByRole('alertdialog')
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

  it('shows the nominations state, closing time and pending count with a review link', async () => {
    mockedGetNominationSettings.mockResolvedValue({
      nominations_closed: false,
      nominations_closes_at: '2026-12-05T18:00:00Z',
      state: 'closing_scheduled',
      pending_nominations_count: 7,
    })
    renderPage()

    expect(await screen.findByText('Closing soon')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /review/i })).toHaveAttribute('href', '/admin/nominations')
  })

  it('requires confirmation before closing nominations now', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    const [trigger] = screen.getAllByRole('button', { name: /close nominations now/i })
    await user.click(trigger)

    expect(mockedUpdateNominationSettings).not.toHaveBeenCalled()
    expect(screen.getByText(/pending nominations can still be reviewed/i)).toBeInTheDocument()

    const confirmButtons = screen.getAllByRole('button', { name: /close nominations now/i })
    await user.click(confirmButtons[confirmButtons.length - 1])
    expect(mockedUpdateNominationSettings).toHaveBeenCalledWith({ nominations_closed: true })
  })

  it('requires confirmation before reopening nominations', async () => {
    mockedGetNominationSettings.mockResolvedValue({
      nominations_closed: true,
      nominations_closes_at: null,
      state: 'closed',
      pending_nominations_count: 2,
    })

    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    const [trigger] = screen.getAllByRole('button', { name: /reopen nominations/i })
    await user.click(trigger)

    expect(mockedUpdateNominationSettings).not.toHaveBeenCalled()

    const confirmButtons = screen.getAllByRole('button', { name: /reopen nominations/i })
    await user.click(confirmButtons[confirmButtons.length - 1])
    expect(mockedUpdateNominationSettings).toHaveBeenCalledWith({ nominations_closed: false })
  })

  it('sends the nomination closing time unshifted, with no timezone conversion', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    const closingInput = screen.getByLabelText(/closing time/i)
    await user.clear(closingInput)
    await user.type(closingInput, '2026-12-10T09:30')
    await user.click(screen.getByRole('button', { name: /save closing time/i }))

    expect(mockedUpdateNominationSettings).toHaveBeenCalledWith({ nominations_closes_at: '2026-12-10T09:30:00' })
  })

  it('requires confirmation before hiding rankings from the public', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show live rankings to the public/i))

    expect(mockedUpdateRankingSettings).not.toHaveBeenCalled()
    expect(screen.getByText(/votes are not affected/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /hide rankings/i }))
    expect(mockedUpdateRankingSettings).toHaveBeenCalledWith({ rankings_visible: false })
  })

  it('requires confirmation before showing rankings to the public', async () => {
    mockedGetRankingSettings.mockResolvedValue({ rankings_visible: false, rankings_show_counts: false, rankings_show_levels: false })
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show live rankings to the public/i))

    expect(mockedUpdateRankingSettings).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: /show rankings/i }))
    expect(mockedUpdateRankingSettings).toHaveBeenCalledWith({ rankings_visible: true })
  })

  it('shows the server\'s message when hiding rankings is refused', async () => {
    mockedUpdateRankingSettings.mockRejectedValue(new ApiError('Something went wrong.', 500))
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show live rankings to the public/i))
    await user.click(screen.getByRole('button', { name: /hide rankings/i }))

    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument()
  })

  it('requires confirmation before turning on vote counts, and reloads settings on success', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show vote counts on public rankings/i))

    expect(mockedUpdateRankingSettings).not.toHaveBeenCalled()
    expect(screen.getByText(/counts update every few minutes/i)).toBeInTheDocument()

    mockedGetRankingSettings.mockResolvedValue({ rankings_visible: true, rankings_show_counts: true, rankings_show_levels: false })
    await user.click(screen.getByRole('button', { name: /show counts/i }))

    expect(mockedUpdateRankingSettings).toHaveBeenCalledWith({ rankings_show_counts: true })
    expect(await screen.findByText(/vote counts are now shown/i)).toBeInTheDocument()
  })

  it('requires confirmation before turning off vote counts', async () => {
    mockedGetRankingSettings.mockResolvedValue({ rankings_visible: true, rankings_show_counts: true, rankings_show_levels: false })
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show vote counts on public rankings/i))

    expect(mockedUpdateRankingSettings).not.toHaveBeenCalled()
    expect(within(openDialog()).getByText(/disappear from the public page within about a minute/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /hide counts/i }))
    expect(mockedUpdateRankingSettings).toHaveBeenCalledWith({ rankings_show_counts: false })
  })

  it('shows the server\'s message when turning on vote counts is refused', async () => {
    mockedUpdateRankingSettings.mockRejectedValue(new ApiError('Something went wrong.', 500))
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show vote counts on public rankings/i))
    await user.click(screen.getByRole('button', { name: /show counts/i }))

    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument()
  })

  it('shows a hint that counts have no effect while rankings are hidden, and keeps the switch usable', async () => {
    mockedGetRankingSettings.mockResolvedValue({ rankings_visible: false, rankings_show_counts: false, rankings_show_levels: false })
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    expect(await screen.findByText(/counts have no effect while rankings are hidden/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/show vote counts on public rankings/i)).not.toBeDisabled()
  })

  it('clears the nomination closing time', async () => {
    mockedGetNominationSettings.mockResolvedValue({
      nominations_closed: false,
      nominations_closes_at: '2026-12-05T18:00:00Z',
      state: 'closing_scheduled',
      pending_nominations_count: 1,
    })
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByRole('button', { name: /^clear$/i }))

    expect(mockedUpdateNominationSettings).toHaveBeenCalledWith({ nominations_closes_at: null })
  })

  it('requires confirmation before turning on standing bars, and reloads settings on success', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show standing bars/i))

    expect(mockedUpdateRankingSettings).not.toHaveBeenCalled()
    expect(screen.getByText(/reveals relative positions, not vote numbers/i)).toBeInTheDocument()

    mockedGetRankingSettings.mockResolvedValue({ rankings_visible: true, rankings_show_counts: false, rankings_show_levels: true })
    await user.click(screen.getByRole('button', { name: /show standing bars/i }))

    expect(mockedUpdateRankingSettings).toHaveBeenCalledWith({ rankings_show_levels: true })
    expect(await screen.findByText(/standing bars are now shown/i)).toBeInTheDocument()
  })

  it('requires confirmation before turning off standing bars', async () => {
    mockedGetRankingSettings.mockResolvedValue({ rankings_visible: true, rankings_show_counts: false, rankings_show_levels: true })
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show standing bars/i))

    expect(mockedUpdateRankingSettings).not.toHaveBeenCalled()
    expect(within(openDialog()).getByText(/standing bars disappear from the public page within about a minute/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /hide standing bars/i }))
    expect(mockedUpdateRankingSettings).toHaveBeenCalledWith({ rankings_show_levels: false })
  })

  it("shows the server's message when turning on standing bars is refused", async () => {
    mockedUpdateRankingSettings.mockRejectedValue(new ApiError('Something went wrong.', 500))
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show standing bars/i))
    await user.click(screen.getByRole('button', { name: /show standing bars/i }))

    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument()
  })

  it('shows a hint that standing bars have no effect while rankings are hidden', async () => {
    mockedGetRankingSettings.mockResolvedValue({ rankings_visible: false, rankings_show_counts: false, rankings_show_levels: false })
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    expect(await screen.findByText(/standing bars have no effect while rankings are hidden/i)).toBeInTheDocument()
  })

  it('shows a hint that exact bars are shown instead while vote counts are on', async () => {
    mockedGetRankingSettings.mockResolvedValue({ rankings_visible: true, rankings_show_counts: true, rankings_show_levels: false })
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    expect(await screen.findByText(/while vote counts are on, exact bars are shown instead/i)).toBeInTheDocument()
  })

  it('disables the standing bars switch while a request runs', async () => {
    let resolveUpdate: (value: unknown) => void = () => {}
    mockedUpdateRankingSettings.mockReturnValue(new Promise((resolve) => (resolveUpdate = resolve)))
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText(/vote fee/i)

    await user.click(screen.getByLabelText(/show standing bars/i))
    await user.click(screen.getByRole('button', { name: /show standing bars/i }))

    // The confirm dialog is a true modal (Radix hides the rest of the page
    // from the accessibility tree while it's open), so the switch behind it
    // is found by id, not by an accessible query, while the dialog is open.
    expect(document.getElementById('rankings-show-levels')).toBeDisabled()
    resolveUpdate({ rankings_visible: true, rankings_show_counts: false, rankings_show_levels: true })
  })

  it('has no accessibility violations once settings have loaded', async () => {
    const { container } = renderPage()
    await screen.findByLabelText(/vote fee/i)

    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with a confirm dialog open', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()
    await screen.findByLabelText(/vote fee/i)

    const [trigger] = screen.getAllByRole('button', { name: /pause voting/i })
    await user.click(trigger)
    await screen.findByRole('alertdialog')

    expect(await axe(container)).toHaveNoViolations()
  })
})
