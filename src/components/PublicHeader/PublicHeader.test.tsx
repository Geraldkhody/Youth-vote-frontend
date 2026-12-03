import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PublicHeader } from './PublicHeader'

describe('PublicHeader', () => {
  it('toggles aria-expanded on the phone menu button', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <PublicHeader />
      </MemoryRouter>,
    )

    const toggle = screen.getByRole('button', { name: /open menu/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes the mobile menu on Escape', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <PublicHeader />
      </MemoryRouter>,
    )

    const toggle = screen.getByRole('button', { name: /open menu/i })
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes the mobile menu when the route changes', async () => {
    function Harness({ path }: { path: string }) {
      return (
        <>
          <PublicHeader />
          {path === '/one' && (
            <Link to="/two" className="test-nav-link">
              Go to two
            </Link>
          )}
        </>
      )
    }

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/one']}>
        <Routes>
          <Route path="/one" element={<Harness path="/one" />} />
          <Route path="/two" element={<Harness path="/two" />} />
        </Routes>
      </MemoryRouter>,
    )

    const toggle = screen.getByRole('button', { name: /open menu/i })
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.click(screen.getByRole('link', { name: /go to two/i }))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
})
