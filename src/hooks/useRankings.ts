import { useCallback, useEffect, useRef, useState } from 'react'
import { getRankings, type RankingsResponse } from '../api/client'

const BASE_REFRESH_MS = 90_000
const JITTER_MS = 15_000

// Loads the public rankings on mount, then keeps refreshing on a timer with
// a randomised offset (so many open tabs don't all hit the server at once),
// paused entirely while the tab is hidden. A failed background refresh
// never clears what's already on screen -- it just flags `refreshFailed` so
// the page can show a small "Could not refresh" note next to the old data.
export function useRankings() {
  const [data, setData] = useState<RankingsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshFailed, setRefreshFailed] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback((isInitial: boolean) => {
    if (isInitial) setLoading(true)
    getRankings()
      .then((result) => {
        setData(result)
        setError(null)
        setRefreshFailed(false)
      })
      .catch((err: Error) => {
        if (isInitial) {
          setError(err.message)
        } else {
          setRefreshFailed(true)
        }
      })
      .finally(() => {
        if (isInitial) setLoading(false)
      })
  }, [])

  const scheduleNext = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    if (document.hidden) return
    const delay = BASE_REFRESH_MS + Math.random() * JITTER_MS
    timeoutRef.current = setTimeout(() => {
      load(false)
      scheduleNext()
    }, delay)
  }, [load])

  useEffect(() => {
    load(true)
    scheduleNext()

    function onVisibilityChange() {
      if (document.hidden) {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
          timeoutRef.current = null
        }
      } else if (!timeoutRef.current) {
        scheduleNext()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
    // Deliberately runs once: load/scheduleNext are stable (useCallback
    // with no changing deps) and re-running this on every render would
    // restart the refresh timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const refresh = useCallback(() => load(false), [load])
  // Retries as if it were the initial load -- used by the error screen's
  // "Retry" button, so a successful retry clears `error` the same way the
  // first successful load would, instead of silently becoming a
  // background refresh with no visible data to show yet.
  const retry = useCallback(() => load(true), [load])

  return { data, loading, error, refreshFailed, refresh, retry }
}
