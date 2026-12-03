import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DialCode } from './DialCode'
import * as config from '../../../config'

describe('DialCode', () => {
  it('renders the code, a copy button with a "Copied" confirmation, and an encoded dial link', async () => {
    vi.spyOn(config, 'USSD_CODE', 'get').mockReturnValue('*713*7732#' as typeof config.USSD_CODE)

    const user = userEvent.setup()
    // userEvent.setup() installs its own clipboard stub on navigator.clipboard,
    // so our mock has to be installed after that, not before.
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    render(<DialCode />)

    expect(screen.getByText('*713*7732#')).toBeInTheDocument()

    const dialLink = screen.getByRole('link', { name: /tap to dial/i })
    expect(dialLink).toHaveAttribute('href', 'tel:%2A713%2A7732%23')

    expect(screen.getByText(/some phones can.t dial codes from a link/i)).toBeInTheDocument()

    const copyButton = screen.getByRole('button')
    expect(copyButton).toHaveTextContent('Copy')
    await user.click(copyButton)
    expect(writeText).toHaveBeenCalledWith('*713*7732#')
    await waitFor(() => expect(copyButton).toHaveTextContent('Copied'))
  })

  it('renders nothing when no USSD code is configured', () => {
    vi.spyOn(config, 'USSD_CODE', 'get').mockReturnValue('' as typeof config.USSD_CODE)
    const { container } = render(<DialCode />)
    expect(container).toBeEmptyDOMElement()
  })
})
