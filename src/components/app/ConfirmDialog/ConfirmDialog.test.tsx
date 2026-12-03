import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import * as React from 'react'
import { ConfirmDialog } from './ConfirmDialog'

function Harness(props: Partial<React.ComponentProps<typeof ConfirmDialog>> & { onConfirm: React.ComponentProps<typeof ConfirmDialog>['onConfirm'] }) {
  const [open, setOpen] = React.useState(true)
  return (
    <>
      <button>Open trigger</button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Approve nomination"
        confirmLabel="Approve"
        {...props}
      />
    </>
  )
}

describe('ConfirmDialog', () => {
  it('disables confirm until a required reason has non-space text', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    render(<Harness onConfirm={onConfirm} reasonLabel="Reason" />)

    const confirmButton = screen.getByRole('button', { name: 'Approve' })
    expect(confirmButton).toBeDisabled()

    await user.type(screen.getByLabelText('Reason'), '   ')
    expect(confirmButton).toBeDisabled()

    await user.type(screen.getByLabelText('Reason'), 'looks good')
    expect(confirmButton).toBeEnabled()
  })

  it('calls onConfirm with the reason and closes on success', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    render(<Harness onConfirm={onConfirm} reasonLabel="Reason" />)

    await user.type(screen.getByLabelText('Reason'), 'looks good')
    await user.click(screen.getByRole('button', { name: 'Approve' }))

    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('looks good'))
    await waitFor(() => expect(screen.queryByText('Approve nomination')).not.toBeInTheDocument())
  })

  it('shows a thrown error exactly and keeps the dialog open', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockRejectedValue(new Error('Nominee already approved'))
    render(<Harness onConfirm={onConfirm} />)

    await user.click(screen.getByRole('button', { name: 'Approve' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Nominee already approved')
    expect(screen.getByText('Approve nomination')).toBeInTheDocument()
  })

  it('disables both buttons while confirm is pending', async () => {
    const user = userEvent.setup()
    let resolve!: () => void
    const onConfirm = vi.fn().mockReturnValue(new Promise<void>((r) => { resolve = r }))
    render(<Harness onConfirm={onConfirm} />)

    await user.click(screen.getByRole('button', { name: 'Approve' }))

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Approve/ })).toBeDisabled()

    resolve()
    await waitFor(() => expect(screen.queryByText('Approve nomination')).not.toBeInTheDocument())
  })

  it('does nothing on Escape while pending', async () => {
    const user = userEvent.setup()
    let resolve!: () => void
    const onConfirm = vi.fn().mockReturnValue(new Promise<void>((r) => { resolve = r }))
    render(<Harness onConfirm={onConfirm} />)

    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await user.keyboard('{Escape}')

    expect(screen.getByText('Approve nomination')).toBeInTheDocument()
    resolve()
    await waitFor(() => expect(screen.queryByText('Approve nomination')).not.toBeInTheDocument())
  })

  it('returns focus to the trigger when closed', async () => {
    const user = userEvent.setup()
    const trigger = document.createElement('button')
    trigger.textContent = 'Open'
    document.body.appendChild(trigger)
    trigger.focus()

    const onConfirm = vi.fn().mockResolvedValue(undefined)
    const Wrapper = () => {
      const [open, setOpen] = React.useState(true)
      return <ConfirmDialog open={open} onOpenChange={setOpen} title="Approve nomination" confirmLabel="Approve" onConfirm={onConfirm} />
    }
    render(<Wrapper />)

    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(screen.queryByText('Approve nomination')).not.toBeInTheDocument())
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })
})
