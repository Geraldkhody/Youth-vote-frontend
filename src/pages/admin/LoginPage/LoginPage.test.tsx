import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { LoginPage } from './LoginPage'
import { AuthProvider } from '../../../context/AuthContext'
import * as client from '../../../api/client'
import { axe } from '../../../test/axe'

vi.mock('../../../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../../../api/client')
  return { ...actual, getCurrentAdmin: vi.fn(), login: vi.fn() }
})

const mockedGetCurrentAdmin = client.getCurrentAdmin as ReturnType<typeof vi.fn>
const mockedLogin = client.login as ReturnType<typeof vi.fn>

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/login']}>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockedGetCurrentAdmin.mockReset().mockRejectedValue(new Error('not logged in'))
  mockedLogin.mockReset()
})

describe('LoginPage', () => {
  it('toggles the password field type via the show/hide icon button', async () => {
    const user = userEvent.setup()
    renderPage()

    const passwordInput = screen.getByLabelText('Password')
    expect(passwordInput).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(passwordInput).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('shows the server message exactly on a failed login', async () => {
    const user = userEvent.setup()
    mockedLogin.mockRejectedValue(new client.ApiError('Invalid email or password', 401))
    renderPage()

    await user.type(screen.getByLabelText('Email'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: /^log in$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })

  it('disables the submit button and shows a spinner while the request is pending', async () => {
    const user = userEvent.setup()
    let resolveLogin: (value: client.Admin) => void = () => {}
    mockedLogin.mockReturnValue(
      new Promise((resolve) => {
        resolveLogin = resolve
      }),
    )
    renderPage()

    await user.type(screen.getByLabelText('Email'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'secret')
    await user.click(screen.getByRole('button', { name: /^log in$/i }))

    const submitButton = screen.getByRole('button', { name: /logging in/i })
    expect(submitButton).toBeDisabled()
    expect(screen.getByRole('status', { name: /working/i })).toBeInTheDocument()

    resolveLogin({ name: 'Admin User', email: 'admin@example.com' })
    await waitFor(() => expect(mockedLogin).toHaveBeenCalledWith('admin@example.com', 'secret'))
  })

  it('has no accessibility violations', async () => {
    const { container } = renderPage()
    await screen.findByLabelText('Email')

    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no accessibility violations with a login error shown', async () => {
    const user = userEvent.setup()
    mockedLogin.mockRejectedValue(new client.ApiError('Invalid email or password', 401))
    const { container } = renderPage()

    await user.type(screen.getByLabelText('Email'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: /^log in$/i }))
    await screen.findByRole('alert')

    expect(await axe(container)).toHaveNoViolations()
  })
})
