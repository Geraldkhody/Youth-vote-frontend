import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { TalliesPage } from './TalliesPage'
import * as client from '../../../api/client'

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
        { rank: 1, code: 'A10', full_name: 'Jane Doe', is_active: true, votes: 8, successful_payments: 7 },
        { rank: 2, code: 'A11', full_name: 'John Smith', is_active: false, votes: 4, successful_payments: 3 },
      ],
    },
  ],
  totals: {
    total_votes: 12,
    successful_payments: 10,
    vote_amount_cedis: 'GH₵10.00',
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

function renderPage() {
  return render(
    <MemoryRouter>
      <TalliesPage />
    </MemoryRouter>,
  )
}

describe('TalliesPage', () => {
  it('renders the totals', async () => {
    renderPage()

    expect(await screen.findByText('12')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getAllByText('GH₵10.00').length).toBeGreaterThan(0)
    expect(screen.getByText(/2 \(GH₵2\.00\)/)).toBeInTheDocument()
  })

  it('shows "All checks passed" when integrity_ok is true', async () => {
    renderPage()
    expect(await screen.findByText(/all checks passed/i)).toBeInTheDocument()
  })

  it('shows a prominent warning listing each non-zero integrity check', async () => {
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
    expect(screen.getByText(/successful payments with no matching vote/i)).toHaveTextContent('3')
    expect(screen.getByText(/amount paid doesn.t match/i)).toHaveTextContent('1')
    expect(screen.getByRole('link', { name: /review transactions/i })).toHaveAttribute('href', '/admin/transactions')
  })

  it('shows an Inactive badge and "Disqualified or inactive" for inactive nominees', async () => {
    renderPage()

    expect(await screen.findByText('John Smith')).toBeInTheDocument()
    expect(screen.getByText(/disqualified or inactive/i)).toBeInTheDocument()
  })

  it('shows a TEST badge for categories flagged as test', async () => {
    mockedGetAdminTallies.mockResolvedValue({
      ...BASE_TALLIES,
      categories: [{ ...BASE_TALLIES.categories[0], is_test: true }],
    })
    renderPage()

    expect(await screen.findByText('Test')).toBeInTheDocument()
  })

  it('sends include_test=1 when the toggle is checked', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Most Supportive')

    await user.click(screen.getByLabelText(/include test categories/i))

    expect(mockedGetAdminTallies).toHaveBeenLastCalledWith(true)
  })

  it('links the unconfirmed total to the Transactions page filtered to needs review', async () => {
    renderPage()
    expect(await screen.findByRole('link', { name: /review/i })).toHaveAttribute(
      'href',
      '/admin/transactions?needs_review=1',
    )
  })

  it('exports the shown rows as CSV with no phone numbers', async () => {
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
    await screen.findByText('Most Supportive')

    await user.click(screen.getByRole('button', { name: /download csv/i }))

    expect(capturedBlob).not.toBeNull()
    const text = await capturedBlob!.text()
    expect(text).toContain('Category,Rank,Code,Name,Votes,Successful payments')
    expect(text).toContain('Most Supportive,1,A10,Jane Doe,8,7')
    expect(text).toContain('Most Supportive,2,A11,John Smith,4,3')
    expect(text).not.toMatch(/0\d{9}/) // no phone-number-shaped digits
  })
})
