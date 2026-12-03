import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ResultsPage } from './ResultsPage'
import { axe } from '../../test/axe'

describe('ResultsPage', () => {
  it('shows no digits anywhere', () => {
    render(
      <MemoryRouter>
        <ResultsPage />
      </MemoryRouter>,
    )

    expect(screen.getByText(/results will be published after voting closes/i)).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/\d/)
  })

  it('has no accessibility violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <ResultsPage />
      </MemoryRouter>,
    )

    expect(await axe(container)).toHaveNoViolations()
  })
})
