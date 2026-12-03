import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ContactPage } from './ContactPage'
import { axe } from '../../test/axe'

describe('ContactPage', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1, name: /contact/i })).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
