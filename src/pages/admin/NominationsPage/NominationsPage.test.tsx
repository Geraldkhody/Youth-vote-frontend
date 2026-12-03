import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { NominationsPage } from './NominationsPage'
import { Toaster } from '@/components/ui/sonner'
import * as client from '../../../api/client'
import { axe } from '../../../test/axe'

vi.mock('../../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../../api/client')
  return {
    ...actual,
    getAllCategories: vi.fn(),
    getNominations: vi.fn(),
    approveNomination: vi.fn(),
    rejectNomination: vi.fn(),
    mergeNomination: vi.fn(),
    getNominees: vi.fn(),
  }
})

const mockedGetAllCategories = client.getAllCategories as ReturnType<typeof vi.fn>
const mockedGetNominations = client.getNominations as ReturnType<typeof vi.fn>
const mockedApprove = client.approveNomination as ReturnType<typeof vi.fn>
const mockedReject = client.rejectNomination as ReturnType<typeof vi.fn>
const mockedMerge = client.mergeNomination as ReturnType<typeof vi.fn>
const mockedGetNominees = client.getNominees as ReturnType<typeof vi.fn>

const pendingNomination = {
  id: 1,
  category_id: 1,
  nominator_name: 'Jane Nominator',
  nominator_phone: '233244999999',
  nominee_name: 'John Nominee',
  nominee_phone: '233244123456',
  nominee_id: null,
  status: 'pending' as const,
  rejection_reason: null,
  reviewed_at: null,
  created_at: '2026-11-01T00:00:00',
}

function renderPage() {
  return render(
    <>
      <NominationsPage />
      <Toaster />
    </>,
  )
}

beforeEach(() => {
  mockedGetAllCategories.mockReset().mockResolvedValue([])
  mockedGetNominations.mockReset().mockResolvedValue([pendingNomination])
  mockedApprove.mockReset()
  mockedReject.mockReset().mockResolvedValue({ ...pendingNomination, status: 'rejected' })
  mockedMerge.mockReset().mockResolvedValue({ ...pendingNomination, status: 'approved' })
  mockedGetNominees.mockReset().mockResolvedValue([{ id: 9, code: 'A10', full_name: 'Existing Nominee', category_id: 1 }])
})

describe('NominationsPage', () => {
  it('shows the server error message when approve is refused', async () => {
    mockedApprove.mockRejectedValue(new client.ApiError("only pending nominations can be approved (this one is 'approved')", 400))
    const user = userEvent.setup()

    renderPage()

    const approveButton = await screen.findByRole('button', { name: /approve/i })
    await user.click(approveButton)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/only pending nominations can be approved/i)
  })

  it('sends the typed reason when rejecting a nomination', async () => {
    const user = userEvent.setup()

    renderPage()

    const rejectButton = await screen.findByRole('button', { name: /^reject$/i })
    await user.click(rejectButton)

    const dialog = await screen.findByRole('alertdialog')
    const reasonField = within(dialog).getByLabelText(/reason for rejection/i)
    await user.type(reasonField, 'Incomplete information')

    const confirmButton = within(dialog).getByRole('button', { name: /^reject$/i })
    await user.click(confirmButton)

    await waitFor(() => expect(mockedReject).toHaveBeenCalledWith(1, 'Incomplete information'))
  })

  it('lists active nominees of the same category and sends the chosen one when merging', async () => {
    const user = userEvent.setup()
    renderPage()

    const mergeButton = await screen.findByRole('button', { name: /merge/i })
    await user.click(mergeButton)

    const dialog = await screen.findByRole('dialog')
    expect(mockedGetNominees).toHaveBeenCalledWith(1)

    const confirmButton = within(dialog).getByRole('button', { name: /confirm merge/i })
    expect(confirmButton).toBeDisabled()

    await user.selectOptions(within(dialog).getByLabelText(/nominee/i), '9')
    expect(confirmButton).not.toBeDisabled()

    await user.click(confirmButton)
    await waitFor(() => expect(mockedMerge).toHaveBeenCalledWith(1, 9))
  })

  it("shows the server's message when the merge is refused", async () => {
    mockedMerge.mockRejectedValue(new client.ApiError('Nominee not found.', 404))
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /merge/i }))
    const dialog = await screen.findByRole('dialog')
    await user.selectOptions(within(dialog).getByLabelText(/nominee/i), '9')
    await user.click(within(dialog).getByRole('button', { name: /confirm merge/i }))

    expect(await screen.findByText('Nominee not found.')).toBeInTheDocument()
  })

  it('has no accessibility violations with a pending nomination listed', async () => {
    const { container } = renderPage()
    await screen.findByRole('button', { name: /approve/i })

    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with no nominations', async () => {
    mockedGetNominations.mockResolvedValue([])
    const { container } = renderPage()
    await screen.findByRole('heading', { level: 1 })

    expect(await axe(container)).toHaveNoViolations()
  })
})
