import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { TransactionsPage } from './TransactionsPage'
import * as client from '../../../api/client'
import { axe } from '../../../test/axe'

vi.mock('../../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../../api/client')
  return { ...actual, getTransactions: vi.fn() }
})

const mockedGetTransactions = client.getTransactions as ReturnType<typeof vi.fn>

const NEEDS_REVIEW_TRANSACTION = {
  reference: 'VAB12CD34EF56',
  nominee_code: 'F65',
  nominee_name: 'Test Nominee',
  quantity: 2,
  amount_cedis: 'GH₵2.00',
  status: 'success' as const,
  needs_review: true,
  review_reason: 'amount mismatch: expected 100 got 101',
  last_status_outcome: 'paid',
  last_status_note: null,
  callback_sent_at: null,
  callback_attempts: 2,
  created_at: '2026-11-29T10:00:00Z',
  phone: '***123',
  minutes_since_fulfilment: 45,
}

beforeEach(() => {
  mockedGetTransactions.mockReset()
})

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/transactions']}>
      <Routes>
        <Route path="/admin/transactions" element={<TransactionsPage />} />
        <Route path="/admin/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('TransactionsPage', () => {
  it('flags a needs_review row with an icon, text, and the reason', async () => {
    mockedGetTransactions.mockResolvedValue([NEEDS_REVIEW_TRANSACTION])
    renderPage()

    expect(await screen.findByText(/needs review/i)).toBeInTheDocument()
    expect(screen.getByText(/amount mismatch/i)).toBeInTheDocument()
  })

  it('shows "not sent, n attempts" when a successful transaction has no callback yet', async () => {
    mockedGetTransactions.mockResolvedValue([NEEDS_REVIEW_TRANSACTION])
    renderPage()

    expect(await screen.findByText(/not sent, 2 attempts/i)).toBeInTheDocument()
  })

  it('shows "sent <time>" when the callback was sent', async () => {
    mockedGetTransactions.mockResolvedValue([
      { ...NEEDS_REVIEW_TRANSACTION, callback_sent_at: '2026-11-29T10:05:00Z' },
    ])
    renderPage()

    expect(await screen.findByText(/sent 29 nov 2026/i)).toBeInTheDocument()
  })

  it('shows "not due" for a non-success transaction', async () => {
    mockedGetTransactions.mockResolvedValue([
      { ...NEEDS_REVIEW_TRANSACTION, status: 'pending' as const, needs_review: false, review_reason: null },
    ])
    renderPage()

    expect(await screen.findByText(/not due/i)).toBeInTheDocument()
  })

  it('has no button that could change a transaction', async () => {
    mockedGetTransactions.mockResolvedValue([NEEDS_REVIEW_TRANSACTION])
    renderPage()
    await screen.findByText(/needs review/i)

    const buttonNames = screen.getAllByRole('button').map((b) => b.textContent?.toLowerCase() ?? '')
    const allowed = ['refresh']
    for (const name of buttonNames) {
      expect(allowed.some((ok) => name.includes(ok))).toBe(true)
    }
  })

  it('redirects to login on a 401', async () => {
    mockedGetTransactions.mockRejectedValue(new client.ApiError('authentication required', 401))
    renderPage()

    expect(await screen.findByText(/login page/i)).toBeInTheDocument()
  })

  it('never logs the phone number to the console', async () => {
    const consoleSpy = vi.spyOn(console, 'log')
    mockedGetTransactions.mockResolvedValue([NEEDS_REVIEW_TRANSACTION])
    renderPage()

    await screen.findByText(/needs review/i)
    expect(consoleSpy).not.toHaveBeenCalled()
    consoleSpy.mockRestore()
  })

  it('has no accessibility violations with a transaction listed', async () => {
    mockedGetTransactions.mockResolvedValue([NEEDS_REVIEW_TRANSACTION])
    const { container } = renderPage()

    await screen.findByText(/needs review/i)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with no transactions', async () => {
    mockedGetTransactions.mockResolvedValue([])
    const { container } = renderPage()

    await screen.findByRole('heading', { level: 1 })
    expect(await axe(container)).toHaveNoViolations()
  })
})
