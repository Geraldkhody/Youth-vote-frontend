import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ResultsPage } from './ResultsPage'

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
})
