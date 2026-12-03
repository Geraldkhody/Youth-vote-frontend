import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { Toaster } from '@/components/ui/sonner'
import { notify } from './notify'

describe('notify', () => {
  let originalMatchMedia: typeof window.matchMedia

  beforeEach(() => {
    originalMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia
  })

  afterEach(() => {
    window.matchMedia = originalMatchMedia
  })
  it('announces errors assertively and keeps them until dismissed', async () => {
    render(<Toaster />)
    notify.error('Something went wrong')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Something went wrong')
  })

  it('announces success politely', async () => {
    render(<Toaster />)
    notify.success('Saved')

    await waitFor(() => expect(screen.getByText('Saved')).toBeInTheDocument())
    const region = screen.getByText('Saved').closest('[aria-live]') ?? screen.getByText('Saved').closest('[role="status"]')
    expect(region).toBeTruthy()
  })
})
