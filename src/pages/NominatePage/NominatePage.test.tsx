import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { NominatePage } from './NominatePage'
import * as client from '../../api/client'
import { ApiError } from '../../api/client'
import { axe } from '../../test/axe'

vi.mock('../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../api/client')
  return {
    ...actual,
    getCategories: vi.fn(),
    createNomination: vi.fn(),
    getNominationStatus: vi.fn(),
  }
})

const mockedGetCategories = client.getCategories as ReturnType<typeof vi.fn>
const mockedCreateNomination = client.createNomination as ReturnType<typeof vi.fn>
const mockedGetNominationStatus = client.getNominationStatus as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetCategories.mockReset()
  mockedCreateNomination.mockReset()
  mockedGetNominationStatus.mockReset().mockResolvedValue({
    state: 'open',
    is_open: true,
    nominations_closes_at: null,
  })
})

function renderPage() {
  return render(
    <MemoryRouter>
      <NominatePage />
    </MemoryRouter>,
  )
}

describe('NominatePage', () => {
  it('shows required errors on empty submit and does not call createNomination', async () => {
    mockedGetCategories.mockResolvedValue([{ id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' }])
    const user = userEvent.setup()
    renderPage()

    await waitFor(() => expect(screen.getByRole('combobox')).not.toBeDisabled())

    await user.click(screen.getByRole('button', { name: /submit nomination/i }))

    expect(await screen.findAllByText(/required/i)).not.toHaveLength(0)
    expect(mockedCreateNomination).not.toHaveBeenCalled()
  })

  it('disables the category select while categories are loading', async () => {
    mockedGetCategories.mockReturnValue(new Promise(() => {})) // never resolves
    renderPage()

    expect(await screen.findByRole('combobox')).toBeDisabled()
  })

  it('shows the nomination form when nominations are open', async () => {
    mockedGetCategories.mockResolvedValue([])
    renderPage()

    expect(await screen.findByRole('heading', { name: /nominate someone/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /submit nomination/i })).toBeInTheDocument()
  })

  it('shows the closing date when nominations are closing soon', async () => {
    mockedGetCategories.mockResolvedValue([])
    mockedGetNominationStatus.mockResolvedValue({
      state: 'closing_scheduled',
      is_open: true,
      nominations_closes_at: '2026-12-05T18:00:00Z',
    })
    renderPage()

    expect(await screen.findByRole('heading', { name: /nominate someone/i })).toBeInTheDocument()
    expect(await screen.findByText(/nominations close on/i)).toHaveTextContent('5 Dec 2026')
    expect(screen.getByRole('button', { name: /submit nomination/i })).toBeInTheDocument()
  })

  it('replaces the form with a closed message when nominations are closed, with a link home', async () => {
    mockedGetCategories.mockResolvedValue([])
    mockedGetNominationStatus.mockResolvedValue({
      state: 'closed',
      is_open: false,
      nominations_closes_at: '2026-11-20T00:00:00Z',
    })
    renderPage()

    expect(await screen.findByRole('heading', { name: /nominations are closed/i })).toBeInTheDocument()
    expect(screen.getByText(/thank you to everyone who took part/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /submit nomination/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/')
  })

  it('shows the server\'s message and hides the form when submit comes back 403 closed', async () => {
    mockedGetCategories.mockResolvedValue([{ id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' }])
    mockedCreateNomination.mockRejectedValue(new ApiError('Nominations are closed.', 403))
    const user = userEvent.setup()
    renderPage()

    await waitFor(() => expect(screen.getByRole('combobox')).not.toBeDisabled())

    await user.selectOptions(screen.getByRole('combobox'), '1')
    await user.type(screen.getByLabelText(/nominee name/i), 'Jane Doe')
    await user.type(screen.getByLabelText(/nominee phone number/i), '0244123456')
    await user.type(screen.getByLabelText(/your name/i), 'John Doe')
    await user.type(screen.getByLabelText(/your phone number/i), '0244987654')
    await user.click(screen.getByRole('button', { name: /submit nomination/i }))

    expect(await screen.findByText('Nominations are closed.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /submit nomination/i })).not.toBeInTheDocument()
  })

  it('has no accessibility violations with the form open', async () => {
    mockedGetCategories.mockResolvedValue([{ id: 1, name: 'Fashionable', code_letter: 'F', description: null, is_active: true, created_at: '' }])
    const { container } = renderPage()

    await screen.findByRole('heading', { name: /nominate someone/i })
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations when nominations are closed', async () => {
    mockedGetCategories.mockResolvedValue([])
    mockedGetNominationStatus.mockResolvedValue({
      state: 'closed',
      is_open: false,
      nominations_closes_at: '2026-11-20T00:00:00Z',
    })
    const { container } = renderPage()

    await screen.findByRole('heading', { name: /nominations are closed/i })
    expect(await axe(container)).toHaveNoViolations()
  })
})
