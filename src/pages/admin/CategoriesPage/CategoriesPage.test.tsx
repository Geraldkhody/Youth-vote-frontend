import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { CategoriesPage } from './CategoriesPage'
import { Toaster } from '@/components/ui/sonner'
import * as client from '../../../api/client'
import { axe } from '../../../test/axe'

vi.mock('../../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../../api/client')
  return {
    ...actual,
    getAllCategories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
  }
})

const mockedGetAllCategories = client.getAllCategories as ReturnType<typeof vi.fn>
const mockedCreateCategory = client.createCategory as ReturnType<typeof vi.fn>
const mockedUpdateCategory = client.updateCategory as ReturnType<typeof vi.fn>
const mockedDeleteCategory = client.deleteCategory as ReturnType<typeof vi.fn>

const CATEGORY = {
  id: 1,
  name: 'Most Supportive',
  code_letter: 'A',
  description: 'For supportive youth',
  is_active: true,
  created_at: '2026-01-01',
}

function renderPage() {
  return render(
    <>
      <CategoriesPage />
      <Toaster />
    </>,
  )
}

beforeEach(() => {
  mockedGetAllCategories.mockReset().mockResolvedValue([CATEGORY])
  mockedCreateCategory.mockReset()
  mockedUpdateCategory.mockReset()
  mockedDeleteCategory.mockReset()
})

describe('CategoriesPage', () => {
  it('lists categories including inactive ones', async () => {
    mockedGetAllCategories.mockResolvedValue([CATEGORY, { ...CATEGORY, id: 2, name: 'Inactive One', is_active: false }])
    renderPage()

    expect(await screen.findByText('Most Supportive')).toBeInTheDocument()
    expect(screen.getByText('Inactive One')).toBeInTheDocument()
  })

  it('creates a category and shows the server message when refused', async () => {
    const user = userEvent.setup()
    mockedCreateCategory.mockRejectedValue(new client.ApiError('Code letter already in use.', 400))
    renderPage()

    await user.click(await screen.findByRole('button', { name: /add category/i }))
    await user.type(screen.getByLabelText(/^name$/i), 'Youth Leader')
    await user.type(screen.getByLabelText(/code letter/i), 'B')
    await user.click(screen.getByRole('button', { name: /^create category$/i }))

    expect(await screen.findByText('Code letter already in use.')).toBeInTheDocument()
    expect(mockedCreateCategory).toHaveBeenCalledWith({ name: 'Youth Leader', code_letter: 'B', description: undefined })
  })

  it('edits a category', async () => {
    const user = userEvent.setup()
    mockedUpdateCategory.mockResolvedValue({ ...CATEGORY, name: 'Renamed' })
    renderPage()

    await user.click(await screen.findByRole('button', { name: /^edit$/i }))
    const nameInput = within(screen.getByRole('dialog')).getByLabelText(/^name$/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Renamed')
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    await waitFor(() =>
      expect(mockedUpdateCategory).toHaveBeenCalledWith(1, { name: 'Renamed', code_letter: 'A', description: 'For supportive youth' }),
    )
  })

  it('requires confirmation before deactivating, and activate/deactivate toggles with the server state', async () => {
    const user = userEvent.setup()
    mockedUpdateCategory.mockResolvedValue({ ...CATEGORY, is_active: false })
    renderPage()
    await screen.findByText('Most Supportive')

    await user.click(screen.getByRole('button', { name: /^deactivate$/i }))
    expect(mockedUpdateCategory).not.toHaveBeenCalled()
    expect(screen.getByText(/hidden from the public categories list/i)).toBeInTheDocument()

    const confirmButtons = screen.getAllByRole('button', { name: /^deactivate$/i })
    await user.click(confirmButtons[confirmButtons.length - 1])
    expect(mockedUpdateCategory).toHaveBeenCalledWith(1, { is_active: false })
  })

  it('requires confirmation before the guarded delete, with a destructive warning', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Most Supportive')

    await user.click(screen.getByRole('button', { name: /^delete$/i }))
    expect(mockedDeleteCategory).not.toHaveBeenCalled()
    expect(screen.getByText(/permanently deletes its nominations and nominees/i)).toBeInTheDocument()

    const confirmButtons = screen.getAllByRole('button', { name: /^delete$/i })
    await user.click(confirmButtons[confirmButtons.length - 1])
    expect(mockedDeleteCategory).toHaveBeenCalledWith(1)
  })

  it('has no accessibility violations with categories listed', async () => {
    const { container } = renderPage()
    await screen.findByText('Most Supportive')

    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with the add-category form open', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()

    await user.click(await screen.findByRole('button', { name: /add category/i }))
    await screen.findByLabelText(/^name$/i)

    expect(await axe(container)).toHaveNoViolations()
  })
})
