import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { TalliesPage } from './TalliesPage'
import * as client from '../../../api/client'
import { axe } from '../../../test/axe'

vi.mock('../../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../../api/client')
  return { ...actual, getAdminTallies: vi.fn() }
})

const mockedGetAdminTallies = client.getAdminTallies as ReturnType<typeof vi.fn>

const BASE_TALLIES = {
  categories: [
    {
      id: 1,
      name: 'Most Supportive',
      is_test: false,
      is_active: true,
      total_votes: 12,
      successful_payments: 10,
      vote_amount_cedis: 'GH₵10.00',
      nominees: [
        { rank: 1, code: 'A10', full_name: 'Jane Doe', is_active: true, votes: 8, percent: 66.7, successful_payments: 7 },
        { rank: 2, code: 'A11', full_name: 'John Smith', is_active: false, votes: 4, percent: 33.3, successful_payments: 3 },
      ],
    },
    {
      id: 2,
      name: 'Youth Leader',
      is_test: false,
      is_active: true,
      total_votes: 5,
      successful_payments: 5,
      vote_amount_cedis: 'GH₵5.00',
      nominees: [{ rank: 1, code: 'B10', full_name: 'Sam Lee', is_active: true, votes: 5, percent: 100, successful_payments: 5 }],
    },
  ],
  totals: {
    total_votes: 17,
    successful_payments: 15,
    vote_amount_cedis: 'GH₵15.00',
    // Still sent by the API -- the page must ignore it entirely.
    unconfirmed: { count: 2, amount_cedis: 'GH₵2.00' },
  },
  integrity: {
    success_transactions_without_vote: 0,
    votes_without_success_transaction: 0,
    amount_mismatch_count: 0,
    integrity_ok: true,
  },
}

beforeEach(() => {
  mockedGetAdminTallies.mockReset().mockResolvedValue(BASE_TALLIES)
})

afterEach(() => {
  Object.defineProperty(document, 'hidden', { value: false, configurable: true })
})

function renderPage() {
  return render(
    <MemoryRouter>
      <TalliesPage />
    </MemoryRouter>,
  )
}

describe('TalliesPage', () => {
  it('never renders the Unconfirmed payments card, even though the API still sends the field', async () => {
    renderPage()
    await screen.findByRole('button', { name: /most supportive/i })

    expect(screen.queryByText(/unconfirmed/i)).not.toBeInTheDocument()
  })

  it('renders three summary cards with formatted numbers, and the amount exactly as returned', async () => {
    renderPage()

    expect(await screen.findByText('17')).toBeInTheDocument()
    expect(screen.getByText('15')).toBeInTheDocument()
    expect(screen.getAllByText('GH₵15.00').length).toBeGreaterThan(0)
    expect(screen.getByText('confirmed votes')).toBeInTheDocument()
    expect(screen.getByText('paid transactions')).toBeInTheDocument()
    expect(screen.getByText('before Hubtel charges')).toBeInTheDocument()
  })

  it('formats large totals with thousands separators', async () => {
    mockedGetAdminTallies.mockResolvedValue({ ...BASE_TALLIES, totals: { ...BASE_TALLIES.totals, total_votes: 12345 } })
    renderPage()

    expect(await screen.findByText('12,345')).toBeInTheDocument()
  })

  it('shows "All integrity checks passed" when integrity_ok is true', async () => {
    renderPage()
    expect(await screen.findByText(/all integrity checks passed/i)).toBeInTheDocument()
  })

  it('lists each non-zero integrity check in words with a Transactions link when a check fails', async () => {
    mockedGetAdminTallies.mockResolvedValue({
      ...BASE_TALLIES,
      integrity: {
        success_transactions_without_vote: 3,
        votes_without_success_transaction: 0,
        amount_mismatch_count: 1,
        integrity_ok: false,
      },
    })
    renderPage()

    expect(await screen.findByText(/data integrity issues found/i)).toBeInTheDocument()
    expect(screen.getByText(/3 successful payments with no matching vote/i)).toBeInTheDocument()
    expect(screen.getByText(/1 votes where the amount paid doesn.t match the quantity/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /review transactions/i })).toHaveAttribute('href', '/admin/transactions')
  })

  it('renders all category cards collapsed by default', async () => {
    renderPage()

    const buttonA = await screen.findByRole('button', { name: /most supportive/i })
    expect(buttonA).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: /youth leader/i })).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens a card when its header is clicked, and Expand all / Collapse all work', async () => {
    const user = userEvent.setup()
    renderPage()

    const buttonA = await screen.findByRole('button', { name: /most supportive/i })
    await user.click(buttonA)
    expect(buttonA).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /youth leader/i })).toHaveAttribute('aria-expanded', 'false')

    await user.click(screen.getByRole('button', { name: /^expand all$/i }))
    expect(screen.getByRole('button', { name: /most supportive/i })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /youth leader/i })).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByRole('button', { name: /^collapse all$/i }))
    expect(screen.getByRole('button', { name: /most supportive/i })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: /youth leader/i })).toHaveAttribute('aria-expanded', 'false')
  })

  it('toggles a card with the keyboard (Enter and Space)', async () => {
    const user = userEvent.setup()
    renderPage()

    const buttonA = await screen.findByRole('button', { name: /most supportive/i })
    buttonA.focus()
    await user.keyboard('{Enter}')
    expect(buttonA).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard(' ')
    expect(buttonA).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps an open card open after a refresh, leaves others closed, and highlights changed rows', async () => {
    mockedGetAdminTallies.mockResolvedValueOnce(BASE_TALLIES)
    const user = userEvent.setup()
    renderPage()

    const buttonA = await screen.findByRole('button', { name: /most supportive/i })
    await user.click(buttonA)
    expect(buttonA).toHaveAttribute('aria-expanded', 'true')

    mockedGetAdminTallies.mockResolvedValueOnce({
      ...BASE_TALLIES,
      categories: [
        {
          ...BASE_TALLIES.categories[0],
          total_votes: 13,
          nominees: [
            { ...BASE_TALLIES.categories[0].nominees[0], votes: 9 },
            BASE_TALLIES.categories[0].nominees[1],
          ],
        },
        BASE_TALLIES.categories[1],
      ],
    })
    await user.click(screen.getByRole('button', { name: /^refresh$/i }))

    await screen.findByText('9')
    expect(screen.getByRole('button', { name: /most supportive/i })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /youth leader/i })).toHaveAttribute('aria-expanded', 'false')

    const changedRow = screen.getByText('Jane Doe').closest('tr')
    expect(changedRow).toHaveAttribute('data-highlighted', 'true')
    const unchangedRow = screen.getByText('John Smith').closest('tr')
    expect(unchangedRow).not.toHaveAttribute('data-highlighted')
  })

  it('filters by search and by category, restoring everything when cleared', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: /most supportive/i })

    expect(screen.getByText(/showing 2 of 2 categories/i)).toBeInTheDocument()

    const search = screen.getByLabelText(/search nominee or code/i)
    await user.type(search, 'Jane')
    expect(screen.queryByRole('button', { name: /youth leader/i })).not.toBeInTheDocument()
    expect(screen.getByText(/showing 1 of 2 categories/i)).toBeInTheDocument()

    await user.clear(search)
    expect(screen.getByRole('button', { name: /youth leader/i })).toBeInTheDocument()
    expect(screen.getByText(/showing 2 of 2 categories/i)).toBeInTheDocument()

    const categorySelect = screen.getByLabelText(/^category$/i)
    await user.selectOptions(categorySelect, '2')
    expect(screen.queryByRole('button', { name: /most supportive/i })).not.toBeInTheDocument()
    expect(screen.getByText(/showing 1 of 2 categories/i)).toBeInTheDocument()

    await user.selectOptions(categorySelect, '')
    expect(screen.getByRole('button', { name: /most supportive/i })).toBeInTheDocument()
    expect(screen.getByText(/showing 2 of 2 categories/i)).toBeInTheDocument()
  })

  it('sends include_test=true when the toggle is checked, and shows TEST badges', async () => {
    mockedGetAdminTallies.mockResolvedValue({
      ...BASE_TALLIES,
      categories: [{ ...BASE_TALLIES.categories[0], is_test: true }],
    })
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: /most supportive/i })

    expect(screen.getByText('Test')).toBeInTheDocument()

    await user.click(screen.getByLabelText(/include test categories/i))
    expect(mockedGetAdminTallies).toHaveBeenLastCalledWith(true)
  })

  it('shows "Disqualified or inactive" for inactive nominees, and gives rank badges accessible names including ties', async () => {
    mockedGetAdminTallies.mockResolvedValue({
      ...BASE_TALLIES,
      categories: [
        {
          ...BASE_TALLIES.categories[0],
          nominees: [
            { rank: 1, code: 'A10', full_name: 'Jane Doe', is_active: true, votes: 8, percent: 47.1, successful_payments: 7 },
            { rank: 1, code: 'A11', full_name: 'Jess Row', is_active: false, votes: 8, percent: 47.1, successful_payments: 2 },
            { rank: 3, code: 'A12', full_name: 'Sam Row', is_active: true, votes: 1, percent: 5.9, successful_payments: 1 },
          ],
        },
      ],
    })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /most supportive/i }))

    expect(screen.getByText(/disqualified or inactive/i)).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: 'Rank 1' })).toHaveLength(2)
    expect(screen.getAllByText('tied')).toHaveLength(2)
    expect(screen.getByRole('img', { name: 'Rank 3' })).toBeInTheDocument()
  })

  it('keeps the vote number in the DOM alongside the proportional bar', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /most supportive/i }))

    const votesNumber = screen.getByText('8')
    const cell = votesNumber.closest('td')
    expect(cell?.querySelector('[aria-hidden="true"]')).toBeTruthy()
    expect(votesNumber).toBeInTheDocument()
  })

  it('gives every table cell a data-label for the phone-stacked layout', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: /most supportive/i }))

    const row = screen.getByText('Jane Doe').closest('tr') as HTMLElement
    for (const label of ['Rank', 'Code', 'Nominee', 'Votes', 'Payments']) {
      expect(row.querySelector(`td[data-label="${label}"]`)).toBeTruthy()
    }
  })

  it('shows no phone numbers anywhere, and the CSV still contains the shown rows with none either', async () => {
    const user = userEvent.setup()
    const createObjectURL = vi.fn().mockReturnValue('blob:mock')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
    let capturedBlob: Blob | null = null
    createObjectURL.mockImplementation((blob: Blob) => {
      capturedBlob = blob
      return 'blob:mock'
    })

    renderPage()
    await user.click(await screen.findByRole('button', { name: /most supportive/i }))

    expect(screen.queryByText(/0\d{9}/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /download csv/i }))
    expect(capturedBlob).not.toBeNull()
    const text = await capturedBlob!.text()
    expect(text).toContain('Category,Rank,Code,Name,Votes,Successful payments')
    expect(text).toContain('Most Supportive,1,A10,Jane Doe,8,7')
    expect(text).toContain('Youth Leader,1,B10,Sam Lee,5,5')
    expect(text).not.toMatch(/0\d{9}/)
  })

  it('shows the updated time in the GMT-labelled UTC format, even under a non-UTC system timezone', async () => {
    vi.stubEnv('TZ', 'America/New_York')
    try {
      renderPage()
      const el = await screen.findByText(/^Updated /)
      expect(el.textContent).toMatch(/^Updated \d{1,2} \w{3} \d{4}, \d{2}:\d{2} GMT$/)
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('pauses the auto-refresh timer while the tab is hidden', async () => {
    vi.useFakeTimers()
    try {
      render(
        <MemoryRouter>
          <TalliesPage />
        </MemoryRouter>,
      )
      await vi.advanceTimersByTimeAsync(0)
      expect(mockedGetAdminTallies).toHaveBeenCalledTimes(1)

      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      await vi.advanceTimersByTimeAsync(60_000)
      expect(mockedGetAdminTallies).toHaveBeenCalledTimes(1)

      Object.defineProperty(document, 'hidden', { value: false, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      await vi.advanceTimersByTimeAsync(30_000)
      expect(mockedGetAdminTallies).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('stops auto-refreshing once the Auto-refresh switch is turned off', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: /most supportive/i })
    expect(mockedGetAdminTallies).toHaveBeenCalledTimes(1)

    await user.click(screen.getByLabelText(/^auto-refresh$/i))

    vi.useFakeTimers()
    try {
      await vi.advanceTimersByTimeAsync(60_000)
      expect(mockedGetAdminTallies).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('has no accessibility violations with categories collapsed', async () => {
    const { container } = renderPage()
    await screen.findByRole('button', { name: /most supportive/i })

    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with a category expanded', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()

    await user.click(await screen.findByRole('button', { name: /most supportive/i }))
    await screen.findByText('Jane Doe')

    expect(await axe(container)).toHaveNoViolations()
  })
})
