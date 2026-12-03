import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { CategoriesPage } from './CategoriesPage'
import * as client from '../../api/client'
import { axe } from '../../test/axe'

vi.mock('../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../api/client')
  return { ...actual, getCategories: vi.fn(), getNominees: vi.fn() }
})

const mockedGetCategories = client.getCategories as ReturnType<typeof vi.fn>
const mockedGetNominees = client.getNominees as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetCategories.mockReset()
  mockedGetNominees.mockReset().mockResolvedValue([])
})

function renderPage() {
  return render(
    <MemoryRouter>
      <CategoriesPage />
    </MemoryRouter>,
  )
}

describe('CategoriesPage', () => {
  it('shows a card per category, linking to its detail page', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: 'Best dressed', is_active: true, created_at: '' },
    ])
    renderPage()

    const link = await screen.findByRole('link', { name: /fashionable/i })
    expect(link).toHaveAttribute('href', '/categories/1')
    expect(screen.getByText('Best dressed')).toBeInTheDocument()
  })

  it('shows the lazily loaded nominee count once it arrives', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
    ])
    mockedGetNominees.mockResolvedValue([
      { id: 10, code: 'F65', full_name: 'Test Nominee', category_id: 1 },
      { id: 11, code: 'F66', full_name: 'Another Nominee', category_id: 1 },
    ])
    renderPage()

    expect(await screen.findByText('2 nominees')).toBeInTheDocument()
  })

  it('shows a friendly message when there are no categories', async () => {
    mockedGetCategories.mockResolvedValue([])
    renderPage()

    expect(await screen.findByText(/categories will be published here soon/i)).toBeInTheDocument()
  })

  it('shows a friendly error message when categories fail to load', async () => {
    mockedGetCategories.mockRejectedValue(new Error('network error'))
    renderPage()

    expect(await screen.findByText(/couldn't load the categories/i)).toBeInTheDocument()
  })

  it('has no accessibility violations with categories loaded', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: 'Best dressed', is_active: true, created_at: '' },
    ])
    const { container } = renderPage()

    await screen.findByRole('link', { name: /fashionable/i })
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with no categories', async () => {
    mockedGetCategories.mockResolvedValue([])
    const { container } = renderPage()

    await screen.findByText(/categories will be published here soon/i)
    expect(await axe(container)).toHaveNoViolations()
  })
})
