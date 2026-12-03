import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProportionBar } from './ProportionBar'

describe('ProportionBar', () => {
  it('contains no text', () => {
    const { container } = render(<ProportionBar value={0.5} />)
    expect(container.textContent).toBe('')
  })

  it('is aria-hidden', () => {
    const { container } = render(<ProportionBar value={0.5} />)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('clamps values above 1 to 100% width', () => {
    const { container } = render(<ProportionBar value={1.5} />)
    const fill = (container.firstChild as HTMLElement).firstChild as HTMLElement
    expect(fill.style.width).toBe('100%')
  })

  it('clamps values below 0 to 0% width', () => {
    const { container } = render(<ProportionBar value={-0.5} />)
    const fill = (container.firstChild as HTMLElement).firstChild as HTMLElement
    expect(fill.style.width).toBe('0%')
  })
})
