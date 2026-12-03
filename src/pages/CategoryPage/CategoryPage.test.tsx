import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { CategoryPage } from './CategoryPage'
import * as client from '../../api/client'
import { axe } from '../../test/axe'

vi.mock('../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../api/client')
  return { ...actual, getCategories: vi.fn(), getNominees: vi.fn(), getVotingStatus: vi.fn() }
})

const mockedGetCategories = client.getCategories as ReturnType<typeof vi.fn>
const mockedGetNominees = client.getNominees as ReturnType<typeof vi.fn>
const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetCategories.mockReset()
  mockedGetNominees.mockReset()
  mockedGetVotingStatus.mockReset().mockResolvedValue({
    state: 'open',
    is_open: true,
    vote_fee_pesewas: 100,
    vote_fee_display: 'GH₵1.00',
    voting_opens_at: '2026-11-25T00:00:00Z',
    voting_closes_at: '2026-11-30T23:59:00Z',
  })
})

function renderPage(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/categories/${id}`]}>
      <Routes>
        <Route path="/categories/:id" element={<CategoryPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CategoryPage', () => {
  it('shows the voting banner', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
    ])
    mockedGetNominees.mockResolvedValue([])
    renderPage('1')
    expect(await screen.findByRole('status')).toHaveTextContent(/voting is open/i)
  })

  it('copies the nominee code and shows a "Copied" confirmation', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
    ])
    mockedGetNominees.mockResolvedValue([{ id: 10, code: 'F65', full_name: 'Test Nominee', category_id: 1 }])

    const user = userEvent.setup()
    // userEvent.setup() installs its own clipboard stub on navigator.clipboard,
    // so our mock has to be installed after that, not before.
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    renderPage('1')

    await screen.findByText('Test Nominee')
    const copyButton = screen.getByRole('button')
    await user.click(copyButton)

    expect(writeText).toHaveBeenCalledWith('F65')
    await waitFor(() => expect(copyButton).toHaveTextContent('Copied'))
  })

  it('shows an empty state with a link to /nominate when there are no nominees', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
    ])
    mockedGetNominees.mockResolvedValue([])
    renderPage('1')

    expect(await screen.findByText(/no approved nominees yet/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /nominate someone/i })).toHaveAttribute('href', '/nominate')
  })

  it('shows a not-found message for an unknown category id', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
    ])
    mockedGetNominees.mockResolvedValue([])
    renderPage('999')

    expect(await screen.findByText(/category not found/i)).toBeInTheDocument()
  })

  it('has no accessibility violations with nominees loaded', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
    ])
    mockedGetNominees.mockResolvedValue([{ id: 10, code: 'F65', full_name: 'Test Nominee', category_id: 1 }])
    const { container } = renderPage('1')

    await screen.findByText('Test Nominee')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with an empty state', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' },
    ])
    mockedGetNominees.mockResolvedValue([])
    const { container } = renderPage('1')

    await screen.findByText(/no approved nominees yet/i)
    expect(await axe(container)).toHaveNoViolations()
  })
})
