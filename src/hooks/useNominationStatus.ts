import { useEffect, useState } from 'react'
import { getNominationStatus, type NominationStatus } from '../api/client'

const REFRESH_MS = 60_000

// Loads the public nomination status on mount and refreshes it every 60s so
// a page left open picks up a close (scheduled or manual) without a reload.
export function useNominationStatus() {
  const [status, setStatus] = useState<NominationStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    function load() {
      getNominationStatus()
        .then((data) => {
          if (!cancelled) {
            setStatus(data)
            setError(null)
          }
        })
        .catch((err: Error) => {
          if (!cancelled) setError(err.message)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }

    load()
    const interval = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  return { status, loading, error }
}
