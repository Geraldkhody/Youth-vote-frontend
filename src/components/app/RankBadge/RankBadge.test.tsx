import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RankBadge } from './RankBadge'

describe('RankBadge', () => {
  it.each([1, 2, 3])('gives rank %i an accessible name', (rank) => {
    render(<RankBadge rank={rank} />)
    expect(screen.getByRole('img', { name: `Rank ${rank}` })).toBeInTheDocument()
  })

  it('gives a plain rank an accessible name too', () => {
    render(<RankBadge rank={9} />)
    expect(screen.getByRole('img', { name: 'Rank 9' })).toBeInTheDocument()
  })

  it('shows "tied" text when tied', () => {
    render(<RankBadge rank={1} tied />)
    expect(screen.getByText('tied')).toBeInTheDocument()
  })

  it('does not show "tied" text by default', () => {
    render(<RankBadge rank={1} />)
    expect(screen.queryByText('tied')).not.toBeInTheDocument()
  })
})
