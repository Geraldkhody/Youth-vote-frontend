import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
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

const TWO_CATEGORIES = [
  { id: 1, name: 'Cat A', nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe' }] },
  { id: 2, name: 'Cat B', nominees: [{ rank: 1, code: 'B10', full_name: 'Sam Lee' }] },
]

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

afterEach(() => {
  window.location.hash = ''
})

function renderPage() {
  return render(
    <MemoryRouter>
      <RankingsPage />
    </MemoryRouter>,
  )
}

describe('RankingsPage', () => {
  it('renders every category collapsed by default', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    renderPage()

    const buttonA = await screen.findByRole('button', { name: /cat a/i })
    expect(buttonA).toHaveAttribute('aria-expanded', 'false')
    const panel = document.getElementById(buttonA.getAttribute('aria-controls')!)
    expect(panel).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('button', { name: /cat b/i })).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens a category when its header is clicked, and Expand all / Collapse all work', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    renderPage()

    const buttonA = await screen.findByRole('button', { name: /cat a/i })
    await user.click(buttonA)
    expect(buttonA).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /cat b/i })).toHaveAttribute('aria-expanded', 'false')

    await user.click(screen.getByRole('button', { name: /^expand all$/i }))
    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /cat b/i })).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByRole('button', { name: /^collapse all$/i }))
    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: /cat b/i })).toHaveAttribute('aria-expanded', 'false')
  })

  it('toggles a category with the keyboard (Enter and Space)', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    renderPage()

    const buttonA = await screen.findByRole('button', { name: /cat a/i })
    buttonA.focus()
    await user.keyboard('{Enter}')
    expect(buttonA).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard(' ')
    expect(buttonA).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps a category open after a refresh brings new data, leaving other categories unchanged', async () => {
    mockedGetRankings.mockResolvedValueOnce({ visible: true, generated_at: 'T1', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    renderPage()

    const buttonA = await screen.findByRole('button', { name: /cat a/i })
    await user.click(buttonA)
    expect(buttonA).toHaveAttribute('aria-expanded', 'true')

    mockedGetRankings.mockResolvedValueOnce({
      visible: true,
      generated_at: 'T2',
      categories: [
        {
          id: 1,
          name: 'Cat A',
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe' },
            { rank: 2, code: 'A20', full_name: 'New Person' },
          ],
        },
        TWO_CATEGORIES[1],
      ],
    })
    await user.click(screen.getByRole('button', { name: /^refresh$/i }))

    expect(await screen.findByText('New Person')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /cat b/i })).toHaveAttribute('aria-expanded', 'false')
  })

  it('search shows only matching categories, opened, with the match highlighted', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: /cat a/i })

    await user.type(screen.getByLabelText(/search nominee or code/i), 'Jane')

    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.queryByRole('button', { name: /cat b/i })).not.toBeInTheDocument()
    expect(document.querySelector('mark')).not.toBeNull()
    expect(document.querySelector('mark strong')?.textContent).toBe('Jane')
  })

  it('shows "No matches" when the search query matches nothing', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: /cat a/i })

    await user.type(screen.getByLabelText(/search nominee or code/i), 'nobody matches this')

    expect(await screen.findByText(/no matches/i)).toBeInTheDocument()
  })

  it('restores the previous manual open/closed state once the search query is cleared', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    renderPage()

    const buttonB = await screen.findByRole('button', { name: /cat b/i })
    await user.click(buttonB) // manually open B; A stays closed

    const search = screen.getByLabelText(/search nominee or code/i)
    await user.type(search, 'Jane')
    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.queryByRole('button', { name: /cat b/i })).not.toBeInTheDocument()

    await user.clear(search)

    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: /cat b/i })).toHaveAttribute('aria-expanded', 'true')
  })

  it('opens the category named by the #category-<id> URL hash on load', async () => {
    window.location.hash = '#category-2'
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    renderPage()

    await screen.findByRole('button', { name: /cat b/i })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cat b/i })).toHaveAttribute('aria-expanded', 'true')
    })
    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows the "tied" label for nominees sharing a rank, and gives rank badges accessible names', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      categories: [
        {
          id: 1,
          name: 'Cat A',
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe' },
            { rank: 1, code: 'A11', full_name: 'Jess Row' },
            { rank: 3, code: 'A12', full_name: 'Sam Lee' },
          ],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))

    expect(screen.getAllByText(/^tied$/i)).toHaveLength(2)
    expect(screen.getAllByRole('img', { name: 'Rank 1, tied' })).toHaveLength(2)
    expect(screen.getByRole('img', { name: 'Rank 3' })).toBeInTheDocument()
  })

  it('shows "Copied" after the copy button is clicked', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    // userEvent.setup() installs its own clipboard stub, so our mock has
    // to be installed after that, not before.
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))
    await user.click(screen.getByRole('button', { name: /^copy$/i }))

    expect(writeText).toHaveBeenCalledWith('A10')
    expect(await screen.findByRole('button', { name: /^copied$/i })).toBeInTheDocument()
  })

  it('shows only the server message when rankings are not visible', async () => {
    mockedGetRankings.mockResolvedValue({ visible: false, message: 'Rankings are not available right now.' })
    renderPage()

    expect(await screen.findByText('Rankings are not available right now.')).toBeInTheDocument()
    expect(screen.queryByText(/unofficial until the results/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows a friendly message and a Retry button on a failed initial load', async () => {
    mockedGetRankings.mockRejectedValue(new Error('Network error'))
    renderPage()

    expect(await screen.findByText(/couldn.t load the rankings/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
  })

  it('shows a friendly message when there are no categories yet', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: [] })
    renderPage()

    expect(await screen.findByText(/will appear here once nominees are approved/i)).toBeInTheDocument()
  })

  it('shows a "Could not refresh" note when a manual refresh fails, keeping the old data', async () => {
    mockedGetRankings.mockResolvedValueOnce({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: /cat a/i })

    mockedGetRankings.mockRejectedValueOnce(new Error('Network error'))
    await user.click(screen.getByRole('button', { name: /^refresh$/i }))

    expect(await screen.findByText(/could not refresh/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cat a/i })).toBeInTheDocument()
  })

  it('shows the updated time with a GMT label, unaffected by the system timezone', async () => {
    vi.stubEnv('TZ', 'America/New_York')
    try {
      mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T23:59:00Z', categories: [] })
      renderPage()

      expect(await screen.findByText(/updated at/i)).toHaveTextContent('30 Nov 2026, 23:59 GMT')
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('shows no digits anywhere except ranks, codes, nominee counts and the updated time', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /^expand all$/i }))

    const section = screen.getByRole('heading', { level: 1 }).closest('section') as HTMLElement
    const banner = screen.getByRole('status')
    const text = (section.textContent ?? '').replace(banner.textContent ?? '', '')

    const countDigits = (s: string) => (s.match(/\d/g) ?? []).length
    // Allowed digit sources for this fixture: each code, each category's
    // "N nominee(s)" count, the updated-at time, and each nominee's rank.
    const allowedDigits =
      countDigits('A10') +
      countDigits('B10') +
      countDigits('1 nominee') +
      countDigits('1 nominee') +
      countDigits('Updated at 30 Nov 2026, 12:00 GMT') +
      countDigits('1') +
      countDigits('1')

    expect(countDigits(text)).toBe(allowedDigits)
  })
})
