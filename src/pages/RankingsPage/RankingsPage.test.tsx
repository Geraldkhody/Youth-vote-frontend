import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { RankingsPage } from './RankingsPage'
import * as client from '../../api/client'

vi.mock('../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../api/client')
  return {
    ...actual,
    getRankings: vi.fn(),
    getVotingStatus: vi.fn(),
    getNominationStatus: vi.fn(),
  }
})

const mockedGetRankings = client.getRankings as ReturnType<typeof vi.fn>
const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>
const mockedGetNominationStatus = client.getNominationStatus as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetRankings.mockReset()
  mockedGetVotingStatus.mockReset().mockResolvedValue({
    state: 'open',
    is_open: true,
    vote_fee_pesewas: 100,
    vote_fee_display: 'GH₵1.00',
    voting_opens_at: '2026-11-25T00:00:00Z',
    voting_closes_at: '2026-11-30T23:59:00Z',
  })
  mockedGetNominationStatus.mockReset().mockResolvedValue({
    state: 'open',
    is_open: true,
    nominations_closes_at: null,
  })
})

function renderPage() {
  return render(
    <MemoryRouter>
      <RankingsPage />
    </MemoryRouter>,
  )
}

describe('RankingsPage', () => {
  it('renders ranks, names and codes, with no digits anywhere else on the page', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      categories: [
        {
          id: 1,
          name: 'Most Supportive',
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe' },
            { rank: 2, code: 'A77', full_name: 'John Smith' },
          ],
        },
      ],
    })
    renderPage()

    expect(await screen.findByText('Jane Doe')).toBeInTheDocument()
    expect(screen.getByText('John Smith')).toBeInTheDocument()
    expect(screen.getByText('A10')).toBeInTheDocument()
    expect(screen.getByText('A77')).toBeInTheDocument()
    expect(screen.getByText('#1')).toBeInTheDocument()
    expect(screen.getByText('#2')).toBeInTheDocument()

    // Scoped to the rankings list itself -- the voting banner above it is
    // allowed its own dates, but nothing in the rankings list should ever
    // carry a number besides a rank or a nominee code.
    const list = screen.getByText('Jane Doe').closest('ol') as HTMLElement
    let text = list.textContent ?? ''
    // Strip the only digits this list is allowed to carry -- each
    // nominee's rank (#1, #2) and their code (A10, A77) -- and nothing
    // else should remain.
    text = text.replace(/#\d+/g, '').replace(/A10/g, '').replace(/A77/g, '')
    expect(text).not.toMatch(/\d/)
  })

  it('shows the shared rank plus a "tied" text label for nominees tied on rank', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      categories: [
        {
          id: 1,
          name: 'Most Supportive',
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe' },
            { rank: 1, code: 'A11', full_name: 'Jess Row' },
            { rank: 3, code: 'A12', full_name: 'Sam Lee' },
          ],
        },
      ],
    })
    renderPage()

    const tiedLabels = await screen.findAllByText(/^tied$/i)
    expect(tiedLabels).toHaveLength(2)
  })

  it('shows only the server message when rankings are not visible', async () => {
    mockedGetRankings.mockResolvedValue({ visible: false, message: 'Rankings are not available right now.' })
    renderPage()

    expect(await screen.findByText('Rankings are not available right now.')).toBeInTheDocument()
    expect(screen.queryByText(/unofficial until the results/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows a friendly message on a failed initial load', async () => {
    mockedGetRankings.mockRejectedValue(new Error('Network error'))
    renderPage()

    expect(await screen.findByText(/couldn.t load the rankings/i)).toBeInTheDocument()
  })

  it('shows a friendly message when there are no categories yet', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: [] })
    renderPage()

    expect(await screen.findByText(/will appear here once nominees are approved/i)).toBeInTheDocument()
  })

  it('shows the updated time with a GMT label, unaffected by the system timezone', async () => {
    vi.stubEnv('TZ', 'America/New_York')
    try {
      mockedGetRankings.mockResolvedValue({
        visible: true,
        generated_at: '2026-11-30T23:59:00Z',
        categories: [],
      })
      renderPage()

      expect(await screen.findByText(/updated at/i)).toHaveTextContent('30 Nov 2026, 23:59 GMT')
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('shows a "Could not refresh" note when a manual refresh fails, keeping the old data', async () => {
    mockedGetRankings.mockResolvedValueOnce({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      categories: [{ id: 1, name: 'Most Supportive', nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe' }] }],
    })
    const user = userEvent.setup()
    renderPage()

    expect(await screen.findByText('Jane Doe')).toBeInTheDocument()

    mockedGetRankings.mockRejectedValueOnce(new Error('Network error'))
    await user.click(screen.getByRole('button', { name: /refresh/i }))

    expect(await screen.findByText(/could not refresh/i)).toBeInTheDocument()
    expect(screen.getByText('Jane Doe')).toBeInTheDocument()
  })
})
