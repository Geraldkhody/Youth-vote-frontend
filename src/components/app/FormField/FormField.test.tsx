import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormField } from './FormField'
import { Input } from '@/components/ui/input'

describe('FormField', () => {
  it('wires the label to the control by id', () => {
    render(
      <FormField id="email" label="Email">
        <Input />
      </FormField>
    )
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('wires a hint via aria-describedby', () => {
    render(
      <FormField id="email" label="Email" hint="We'll never share this.">
        <Input />
      </FormField>
    )
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-describedby', 'email-hint')
    expect(screen.getByText("We'll never share this.")).toHaveAttribute('id', 'email-hint')
  })

  it('shows the error with role alert and marks the control invalid', () => {
    render(
      <FormField id="email" label="Email" error="Email is required">
        <Input />
      </FormField>
    )
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'email-error')
    const error = screen.getByRole('alert')
    expect(error).toHaveTextContent('Email is required')
    expect(error).toHaveAttribute('id', 'email-error')
  })

  it('describes both hint and error together when both are present', () => {
    render(
      <FormField id="email" label="Email" hint="hint text" error="error text">
        <Input />
      </FormField>
    )
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-describedby', 'email-hint email-error')
  })
})
