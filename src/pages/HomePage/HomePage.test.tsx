import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { HomePage } from './HomePage'
import * as client from '../../api/client'
import { axe } from '../../test/axe'

vi.mock('../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../api/client')
  return { ...actual, getCategories: vi.fn(), getVotingStatus: vi.fn(), getNominationStatus: vi.fn() }
})

const mockedGetCategories = client.getCategories as ReturnType<typeof vi.fn>
const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>
const mockedGetNominationStatus = client.getNominationStatus as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetCategories.mockReset()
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

function renderHomePage() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
}

describe('HomePage', () => {
  it('shows a "Nominate someone" button linking to /nominate', async () => {
    mockedGetCategories.mockResolvedValue([])
    renderHomePage()

    const links = await screen.findAllByRole('link', { name: /nominate someone/i })
    expect(links.length).toBeGreaterThan(0)
    links.forEach((link) => expect(link).toHaveAttribute('href', '/nominate'))
  })

  it('shows a category card for each active category returned by the API', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Most Supportive', code_letter: 'A', description: 'For the biggest cheerleader', is_active: true, created_at: '' },
      { id: 2, name: 'Youth Leader', code_letter: 'B', description: null, is_active: true, created_at: '' },
    ])
    renderHomePage()

    expect(await screen.findByText('Most Supportive')).toBeInTheDocument()
    expect(screen.getByText('For the biggest cheerleader')).toBeInTheDocument()
    expect(screen.getByText('Youth Leader')).toBeInTheDocument()
  })

  it('shows a friendly message when there are no categories', async () => {
    mockedGetCategories.mockResolvedValue([])
    renderHomePage()

    expect(await screen.findByText(/categories will be published here soon/i)).toBeInTheDocument()
  })

  it('shows the vote fee from the API, not a hard-coded amount', async () => {
    mockedGetCategories.mockResolvedValue([])
    mockedGetVotingStatus.mockResolvedValue({
      state: 'open',
      is_open: true,
      vote_fee_pesewas: 250,
      vote_fee_display: 'GH₵2.50',
      voting_opens_at: '2026-11-25T00:00:00Z',
      voting_closes_at: '2026-11-30T23:59:00Z',
    })
    renderHomePage()

    expect(await screen.findAllByText(/GH₵2\.50/)).not.toHaveLength(0)
  })

  it('renders a complete hero with no photo files present, falling back to the SVG illustration', async () => {
    mockedGetCategories.mockResolvedValue([])
    renderHomePage()

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /celebrating/i })).toBeInTheDocument()
  })

  it('replaces the "Nominate someone" buttons with a non-link label once nominations are closed', async () => {
    mockedGetCategories.mockResolvedValue([])
    mockedGetNominationStatus.mockResolvedValue({
      state: 'closed',
      is_open: false,
      nominations_closes_at: '2026-11-20T00:00:00Z',
    })
    renderHomePage()

    const labels = await screen.findAllByText(/nominations are closed/i)
    expect(labels.length).toBeGreaterThan(0)
    labels.forEach((label) => expect(label.tagName).not.toBe('A'))

    expect(screen.queryByRole('link', { name: /nominate someone/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^nominate$/i })).not.toBeInTheDocument()
  })

  it('has no accessibility violations with categories loaded', async () => {
    mockedGetCategories.mockResolvedValue([
      { id: 1, name: 'Most Supportive', code_letter: 'A', description: 'For the biggest cheerleader', is_active: true, created_at: '' },
    ])
    const { container } = renderHomePage()
    await screen.findByText('Most Supportive')

    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with no categories', async () => {
    mockedGetCategories.mockResolvedValue([])
    const { container } = renderHomePage()
    await screen.findByText(/categories will be published here soon/i)

    expect(await axe(container)).toHaveNoViolations()
  })
})
