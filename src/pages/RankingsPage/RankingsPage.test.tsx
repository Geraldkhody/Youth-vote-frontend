import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { RankingsPage } from './RankingsPage'
import * as client from '../../api/client'
import { axe } from '../../test/axe'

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
    expect(screen.getAllByRole('img', { name: 'Rank 1' })).toHaveLength(2)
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
    const copyButton = screen.getByText('A10').closest('li')!.querySelector('button')!
    await user.click(copyButton)

    expect(writeText).toHaveBeenCalledWith('A10')
    await waitFor(() => expect(copyButton).toHaveTextContent('Copied'))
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

  it('shows no digits anywhere except ranks, codes, nominee counts and the updated time, with show_counts false and no votes fields', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', show_counts: false, categories: TWO_CATEGORIES })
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

  it('shows each nominee\'s server-sent vote count, formatted, with the right singular/plural label, including zero', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      show_counts: true,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 1240 },
            { rank: 2, code: 'A11', full_name: 'John Smith', votes: 0 },
            { rank: 3, code: 'A12', full_name: 'Sam Lee', votes: 1 },
          ],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))

    expect(screen.getByText('1,240 votes')).toBeInTheDocument()
    expect(screen.getByText('0 votes')).toBeInTheDocument()
    expect(screen.getByText('1 vote')).toBeInTheDocument()
    expect(screen.getByText(/vote counts are live and unofficial/i)).toBeInTheDocument()
  })

  it('never replaces the vote number with the proportional bar', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      show_counts: true,
      categories: [{ id: 1, name: 'Cat A', nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 1240 }] }],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))

    const votesNumber = await screen.findByText('1,240 votes')
    expect(votesNumber).toBeInTheDocument()
    // The number and the decorative bar are siblings inside the same cell --
    // the bar is additional, never a replacement.
    expect(votesNumber.parentElement?.children.length).toBe(2)
  })

  it('never shows a count for a nominee the server did not send one for, even when show_counts is true', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      show_counts: true,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 5 },
            { rank: 2, code: 'A11', full_name: 'John Smith' },
          ],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))

    expect(await screen.findByText('5 votes')).toBeInTheDocument()
    const johnRow = screen.getByText('John Smith').closest('li') as HTMLElement
    expect(within(johnRow).queryByText(/vote/)).not.toBeInTheDocument()
  })

  it('removes the numbers after a refresh turns show_counts off, keeping open categories open', async () => {
    mockedGetRankings.mockResolvedValueOnce({
      visible: true,
      generated_at: 'T1',
      show_counts: true,
      categories: [{ id: 1, name: 'Cat A', nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 5 }] }],
    })
    const user = userEvent.setup()
    renderPage()
    const buttonA = await screen.findByRole('button', { name: /cat a/i })
    await user.click(buttonA)
    expect(await screen.findByText('5 votes')).toBeInTheDocument()

    mockedGetRankings.mockResolvedValueOnce({
      visible: true,
      generated_at: 'T2',
      show_counts: false,
      categories: [{ id: 1, name: 'Cat A', nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe' }] }],
    })
    await user.click(screen.getByRole('button', { name: /^refresh$/i }))

    await waitFor(() => expect(screen.queryByText('5 votes')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'true')
  })

  it('highlights a row whose vote count changed since the last refresh, leaving unchanged rows alone', async () => {
    mockedGetRankings.mockResolvedValueOnce({
      visible: true,
      generated_at: 'T1',
      show_counts: true,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 5 },
            { rank: 2, code: 'A11', full_name: 'John Smith', votes: 3 },
          ],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))
    await screen.findByText('5 votes')

    mockedGetRankings.mockResolvedValueOnce({
      visible: true,
      generated_at: 'T2',
      show_counts: true,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 6 },
            { rank: 2, code: 'A11', full_name: 'John Smith', votes: 3 },
          ],
        },
      ],
    })
    await user.click(screen.getByRole('button', { name: /^refresh$/i }))
    await screen.findByText('6 votes')

    const changedRow = screen.getByText('Jane Doe').closest('li')
    expect(changedRow).toHaveAttribute('data-highlighted', 'true')
    const unchangedRow = screen.getByText('John Smith').closest('li')
    expect(unchangedRow).not.toHaveAttribute('data-highlighted')
  })

  it('does not highlight a changed row under prefers-reduced-motion', async () => {
    const originalMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }) as unknown as MediaQueryList,
    )

    try {
      mockedGetRankings.mockResolvedValueOnce({
        visible: true,
        generated_at: 'T1',
        show_counts: true,
        categories: [{ id: 1, name: 'Cat A', nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 5 }] }],
      })
      const user = userEvent.setup()
      renderPage()
      await user.click(await screen.findByRole('button', { name: /cat a/i }))
      await screen.findByText('5 votes')

      mockedGetRankings.mockResolvedValueOnce({
        visible: true,
        generated_at: 'T2',
        show_counts: true,
        categories: [{ id: 1, name: 'Cat A', nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 6 }] }],
      })
      await user.click(screen.getByRole('button', { name: /^refresh$/i }))
      await screen.findByText('6 votes')

      const row = screen.getByText('Jane Doe').closest('li')
      expect(row).not.toHaveAttribute('data-highlighted')
    } finally {
      window.matchMedia = originalMatchMedia
    }
  })

  it('renders no standing bar, label or legend when show_levels is false', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      show_counts: false,
      show_levels: false,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          levels_ready: true,
          nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', level: 20 }],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))

    expect(screen.queryByText(/leading/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/bars show how close/i)).not.toBeInTheDocument()
  })

  it('draws a standing bar with the right width fraction and label for each level band', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      show_counts: false,
      show_levels: true,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          levels_ready: true,
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Leader', level: 20 },
            { rank: 2, code: 'A11', full_name: 'VeryClose', level: 17 },
            { rank: 3, code: 'A12', full_name: 'CloseBehind', level: 12 },
            { rank: 4, code: 'A13', full_name: 'SlightlyBehind', level: 6 },
            { rank: 5, code: 'A14', full_name: 'FarBehindNominee', level: 0 },
          ],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))

    expect(screen.getByText('Bars show how close each nominee is to the leader. A full bar is the leader.')).toBeInTheDocument()

    const expectations: [string, string, string][] = [
      ['Leader', 'Leading', '100%'],
      ['VeryClose', 'Very close to the leader', '85%'],
      ['CloseBehind', 'Close behind', '60%'],
      ['SlightlyBehind', 'Behind', '30%'],
      ['FarBehindNominee', 'Far behind', '0%'],
    ]
    for (const [name, label, width] of expectations) {
      const row = screen.getByText(name).closest('li') as HTMLElement
      expect(within(row).getByText(label)).toBeInTheDocument()
      const fill = row.querySelector('[aria-hidden="true"] > div') as HTMLElement
      expect(fill.style.width).toBe(width)
    }
  })

  it('never renders the level number or a percentage as text, title or aria-label', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      show_counts: false,
      show_levels: true,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          levels_ready: true,
          nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', level: 17 }],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))

    const row = screen.getByText('Jane Doe').closest('li') as HTMLElement
    expect(row.textContent).not.toMatch(/17/)
    expect(row.textContent).not.toMatch(/%/)
    expect(row.querySelectorAll('[title]')).toHaveLength(0)
    for (const el of row.querySelectorAll('[aria-label]')) {
      expect(el.getAttribute('aria-label')).not.toMatch(/17|%/)
    }
  })

  it('draws no bar for a nominee without a level, and shows the not-ready message with no bars when the category is not ready', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      show_counts: false,
      show_levels: true,
      categories: [
        { id: 1, name: 'Cat A', levels_ready: true, nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe' }] },
        {
          id: 2,
          name: 'Cat B',
          levels_ready: false,
          nominees: [{ rank: 1, code: 'B10', full_name: 'Sam Lee' }],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))
    await user.click(screen.getByRole('button', { name: /cat b/i }))

    expect(screen.getByText('Jane Doe').closest('li')?.querySelector('.standingLabel, [class*="standingLabel"]')).toBeNull()
    expect(screen.getByText(/standing bars appear once voting is under way/i)).toBeInTheDocument()
    expect(screen.getByText('Sam Lee').closest('li')?.querySelector('[class*="standingLabel"]')).toBeNull()
  })

  it('keeps the exact bar and number for a nominee with votes, and draws no standing bar for it', async () => {
    mockedGetRankings.mockResolvedValue({
      visible: true,
      generated_at: '2026-11-30T12:00:00Z',
      show_counts: true,
      show_levels: true,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          levels_ready: true,
          nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', votes: 5, level: 20 }],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /cat a/i }))

    expect(await screen.findByText('5 votes')).toBeInTheDocument()
    expect(screen.queryByText(/leading/i)).not.toBeInTheDocument()
  })

  it('removes standing bars and labels after a refresh turns show_levels off, keeping open categories open', async () => {
    mockedGetRankings.mockResolvedValueOnce({
      visible: true,
      generated_at: 'T1',
      show_counts: false,
      show_levels: true,
      categories: [
        {
          id: 1,
          name: 'Cat A',
          levels_ready: true,
          nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', level: 20 }],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    const buttonA = await screen.findByRole('button', { name: /cat a/i })
    await user.click(buttonA)
    expect(await screen.findByText('Leading')).toBeInTheDocument()

    mockedGetRankings.mockResolvedValueOnce({
      visible: true,
      generated_at: 'T2',
      show_counts: false,
      show_levels: false,
      categories: [{ id: 1, name: 'Cat A', nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe' }] }],
    })
    await user.click(screen.getByRole('button', { name: /^refresh$/i }))

    await waitFor(() => expect(screen.queryByText('Leading')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: /cat a/i })).toHaveAttribute('aria-expanded', 'true')
  })

  it('applies no animation class to the standing bar fill under reduced motion', async () => {
    const originalMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }) as unknown as MediaQueryList,
    )

    try {
      mockedGetRankings.mockResolvedValue({
        visible: true,
        generated_at: '2026-11-30T12:00:00Z',
        show_counts: false,
        show_levels: true,
        categories: [
          {
            id: 1,
            name: 'Cat A',
            levels_ready: true,
            nominees: [{ rank: 1, code: 'A10', full_name: 'Jane Doe', level: 20 }],
          },
        ],
      })
      const user = userEvent.setup()
      renderPage()
      await user.click(await screen.findByRole('button', { name: /cat a/i }))

      const fill = (await screen.findByText('Jane Doe')).closest('li')!.querySelector('[aria-hidden="true"] > div') as HTMLElement
      expect(fill.className).not.toMatch(/animated/i)
    } finally {
      window.matchMedia = originalMatchMedia
    }
  })

  it('has no accessibility violations with categories collapsed', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const { container } = renderPage()

    await screen.findByRole('button', { name: /cat a/i })
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with a category expanded', async () => {
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: TWO_CATEGORIES })
    const user = userEvent.setup()
    const { container } = renderPage()

    await user.click(await screen.findByRole('button', { name: /cat a/i }))
    await screen.findByText('Jane Doe')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations when rankings are not visible', async () => {
    mockedGetRankings.mockResolvedValue({ visible: false, message: 'Rankings are not available right now.' })
    const { container } = renderPage()

    await screen.findByText('Rankings are not available right now.')
    expect(await axe(container)).toHaveNoViolations()
  })
})
