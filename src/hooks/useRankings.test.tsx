import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { useRankings } from './useRankings'
import * as client from '../api/client'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof client>('../api/client')
  return { ...actual, getRankings: vi.fn() }
})

const mockedGetRankings = client.getRankings as ReturnType<typeof vi.fn>

function Harness() {
  const { data, loading, refreshFailed } = useRankings()
  if (loading) return <div>loading</div>
  return (
    <div>
      <div data-testid="generated">{data?.visible ? data.generated_at : ''}</div>
      <div data-testid="failed">{refreshFailed ? 'failed' : 'ok'}</div>
    </div>
  )
}

beforeEach(() => {
  mockedGetRankings.mockReset()
})

describe('useRankings', () => {
  it('stops polling while the tab is hidden and resumes once visible again', async () => {
    vi.useFakeTimers()
    mockedGetRankings.mockResolvedValue({ visible: true, generated_at: 'A', categories: [] })

    render(<Harness />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(mockedGetRankings).toHaveBeenCalledTimes(1)

    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(200_000)
    })
    expect(mockedGetRankings).toHaveBeenCalledTimes(1)

    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(110_000)
    })
    expect(mockedGetRankings).toHaveBeenCalledTimes(2)

    vi.useRealTimers()
  })

  it('keeps showing the previous data when a background refresh fails', async () => {
    vi.useFakeTimers()
    mockedGetRankings.mockResolvedValueOnce({ visible: true, generated_at: 'FIRST', categories: [] })
    render(<Harness />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(screen.getByTestId('generated')).toHaveTextContent('FIRST')
    expect(screen.getByTestId('failed')).toHaveTextContent('ok')

    mockedGetRankings.mockRejectedValueOnce(new Error('network error'))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(110_000)
    })

    expect(screen.getByTestId('generated')).toHaveTextContent('FIRST')
    expect(screen.getByTestId('failed')).toHaveTextContent('failed')

    vi.useRealTimers()
  })
})
