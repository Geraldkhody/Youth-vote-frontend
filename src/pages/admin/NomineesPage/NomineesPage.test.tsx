import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { NomineesPage } from './NomineesPage'
import { Toaster } from '@/components/ui/sonner'
import * as client from '../../../api/client'
import { axe } from '../../../test/axe'

vi.mock('../../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../../api/client')
  return {
    ...actual,
    getCategories: vi.fn(),
    getNominees: vi.fn(),
    getNominee: vi.fn(),
    updateNominee: vi.fn(),
    deactivateNominee: vi.fn(),
  }
})

const mockedGetCategories = client.getCategories as ReturnType<typeof vi.fn>
const mockedGetNominees = client.getNominees as ReturnType<typeof vi.fn>
const mockedGetNominee = client.getNominee as ReturnType<typeof vi.fn>
const mockedUpdateNominee = client.updateNominee as ReturnType<typeof vi.fn>
const mockedDeactivateNominee = client.deactivateNominee as ReturnType<typeof vi.fn>

const CATEGORY = { id: 1, name: 'Most Supportive', code_letter: 'A', description: null, is_active: true, created_at: '2026-01-01' }
const NOMINEE_SUMMARY = { id: 10, code: 'A10', full_name: 'Jane Doe', category_id: 1 }
const NOMINEE = { ...NOMINEE_SUMMARY, phone: '233244123456', is_active: true, deactivation_reason: null, created_at: '2026-01-01' }

function renderPage() {
  return render(
    <>
      <NomineesPage />
      <Toaster />
    </>,
  )
}

beforeEach(() => {
  mockedGetCategories.mockReset().mockResolvedValue([CATEGORY])
  mockedGetNominees.mockReset().mockResolvedValue([NOMINEE_SUMMARY])
  mockedGetNominee.mockReset().mockResolvedValue(NOMINEE)
  mockedUpdateNominee.mockReset().mockResolvedValue(NOMINEE)
  mockedDeactivateNominee.mockReset().mockResolvedValue({ ...NOMINEE, is_active: false, deactivation_reason: 'Ineligible' })
})

describe('NomineesPage', () => {
  it('lists only active nominees for the chosen category', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /most supportive/i }))

    expect(await screen.findByText('Jane Doe')).toBeInTheDocument()
    expect(mockedGetNominees).toHaveBeenCalledWith(1)
  })

  it('shows the full nominee detail including phone, and saves edits', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /most supportive/i }))
    await user.click(await screen.findByRole('button', { name: /^view$/i }))

    expect(await screen.findByDisplayValue('233244123456')).toBeInTheDocument()

    const nameInput = screen.getByLabelText(/full name/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Jane D. Doe')
    await user.click(screen.getByRole('button', { name: /^save changes$/i }))

    await waitFor(() => expect(mockedUpdateNominee).toHaveBeenCalledWith(10, { full_name: 'Jane D. Doe', phone: '233244123456' }))
  })

  it('shows the server error when saving is refused', async () => {
    mockedUpdateNominee.mockRejectedValue(new client.ApiError('Phone number already in use.', 400))
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /most supportive/i }))
    await user.click(await screen.findByRole('button', { name: /^view$/i }))
    await screen.findByDisplayValue('233244123456')
    await user.click(screen.getByRole('button', { name: /^save changes$/i }))

    expect(await screen.findByText('Phone number already in use.')).toBeInTheDocument()
  })

  it('requires a reason to deactivate a nominee', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /most supportive/i }))
    await user.click(await screen.findByRole('button', { name: /^view$/i }))
    await screen.findByDisplayValue('233244123456')

    await user.click(screen.getByRole('button', { name: /^deactivate$/i }))
    await screen.findByRole('alertdialog')
    const confirmButton = screen.getAllByRole('button', { name: /^deactivate$/i }).pop()!
    expect(confirmButton).toBeDisabled()

    await user.type(screen.getByLabelText(/reason for deactivation/i), 'Ineligible')
    expect(confirmButton).not.toBeDisabled()
    await user.click(confirmButton)

    await waitFor(() => expect(mockedDeactivateNominee).toHaveBeenCalledWith(10, 'Ineligible'))
  })

  it("has no accessibility violations with a category's nominees listed", async () => {
    const user = userEvent.setup()
    const { container } = renderPage()

    await user.click(await screen.findByRole('button', { name: /most supportive/i }))
    await screen.findByText('Jane Doe')

    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with the detail panel open', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()

    await user.click(await screen.findByRole('button', { name: /most supportive/i }))
    await user.click(await screen.findByRole('button', { name: /^view$/i }))
    await screen.findByLabelText(/full name/i)

    expect(await axe(container)).toHaveNoViolations()
  })
})
