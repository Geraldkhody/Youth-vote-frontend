import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { App } from './App'
import * as client from './api/client'
import { EVENT_NAME } from './config'

vi.mock('./api/client', async () => {
  const actual = await vi.importActual<typeof client>('./api/client')
  return {
    ...actual,
    getVotingStatus: vi.fn(),
    getNominationStatus: vi.fn(),
    getCategories: vi.fn(),
    getNominees: vi.fn(),
    getRankings: vi.fn(),
    getCurrentAdmin: vi.fn(),
  }
})

const mockedGetVotingStatus = client.getVotingStatus as ReturnType<typeof vi.fn>
const mockedGetNominationStatus = client.getNominationStatus as ReturnType<typeof vi.fn>
const mockedGetCategories = client.getCategories as ReturnType<typeof vi.fn>
const mockedGetNominees = client.getNominees as ReturnType<typeof vi.fn>
const mockedGetRankings = client.getRankings as ReturnType<typeof vi.fn>
const mockedGetCurrentAdmin = client.getCurrentAdmin as ReturnType<typeof vi.fn>

beforeEach(() => {
  mockedGetVotingStatus.mockReset().mockResolvedValue({
    state: 'open',
    is_open: true,
    vote_fee_pesewas: 100,
    vote_fee_display: 'GH₵1.00',
    voting_opens_at: '2026-11-25T00:00:00Z',
    voting_closes_at: '2026-11-30T23:59:00Z',
  })
  mockedGetNominationStatus.mockReset().mockResolvedValue({ state: 'open', is_open: true, nominations_closes_at: null })
  mockedGetCategories.mockReset().mockResolvedValue([])
  mockedGetNominees.mockReset().mockResolvedValue([])
  mockedGetRankings.mockReset().mockResolvedValue({ visible: true, generated_at: '2026-11-30T12:00:00Z', categories: [] })
  mockedGetCurrentAdmin.mockReset().mockRejectedValue(new Error('not logged in'))
})

const PUBLIC_ROUTES = ['/', '/nominate', '/categories', '/vote', '/results', '/rankings', '/faq', '/contact']

describe('App public routes', () => {
  it.each(PUBLIC_ROUTES)('renders exactly one h1 and sets the document title on %s', async (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )

    const headings = await screen.findAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    await waitFor(() => expect(document.title.endsWith(` | ${EVENT_NAME}`)).toBe(true))
  })

  it('has the skip link as the first focusable element, and the main/header/footer landmarks', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    await screen.findAllByRole('heading', { level: 1 })
    const focusable = document.querySelectorAll('a, button, input, select, textarea, [tabindex]')
    expect(focusable[0]).toHaveTextContent(/skip to main content/i)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('moves focus to <main> when navigating between public routes', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findAllByRole('heading', { level: 1 })

    const faqLink = screen.getAllByRole('link', { name: /^faq$/i })[0]
    faqLink.click()

    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('replaces the Nominate link with a non-link label once nominations are closed', async () => {
    mockedGetNominationStatus.mockResolvedValue({
      state: 'closed',
      is_open: false,
      nominations_closes_at: '2026-11-20T00:00:00Z',
    })
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findAllByText(/nominations closed/i)).not.toHaveLength(0)
    expect(screen.queryByRole('link', { name: /^nominate$/i })).not.toBeInTheDocument()
  })

  it('shows a friendly not-found page with a link home for an unknown route', async () => {
    render(
      <MemoryRouter initialEntries={['/this-page-does-not-exist']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByText(/page not found/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/')
  })
})

describe('App admin routes', () => {
  beforeEach(() => {
    mockedGetCurrentAdmin.mockReset().mockResolvedValue({ name: 'Admin User', email: 'admin@example.com' })
  })

  it('shows an unknown admin route as a not-found page inside the admin shell', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/this-page-does-not-exist']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByText(/page not found/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to nominations/i })).toHaveAttribute('href', '/admin/nominations')
    // Still inside the admin shell, not the public layout.
    expect(screen.getByRole('navigation', { name: /admin navigation/i })).toBeInTheDocument()
  })

  it('adds a noindex meta tag while an admin route is mounted and removes it on leaving', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/nominations']}>
        <App />
      </MemoryRouter>,
    )

    await waitFor(() => expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex'))

    unmount()
    expect(document.querySelector('meta[name="robots"]')).not.toBeInTheDocument()
  })

  it('redirects to /admin/login when hitting an admin route while logged out', async () => {
    mockedGetCurrentAdmin.mockReset().mockRejectedValue(new client.ApiError('authentication required', 401))

    render(
      <MemoryRouter initialEntries={['/admin/tallies']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { level: 2, name: /log in/i })).toBeInTheDocument()
  })
})
