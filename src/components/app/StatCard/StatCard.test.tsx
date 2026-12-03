import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatCard } from './StatCard'

describe('StatCard', () => {
  it('prints the value exactly as passed, without reformatting it', () => {
    render(<StatCard label="Total raised" value="GH₵1,240.50" />)
    expect(screen.getByText('GH₵1,240.50')).toBeInTheDocument()
  })
})
