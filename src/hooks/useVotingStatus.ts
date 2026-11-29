import { useEffect, useState } from 'react'
import { getVotingStatus, type VotingStatus } from '../api/client'

const REFRESH_MS = 60_000

// Loads the public voting status on mount and refreshes it every 60s so a
// page left open picks up state changes (opens, pauses, closes) without a
// reload. Only used by public pages -- never config -- since the fee and
// state are always the live value from the API.
export function useVotingStatus() {
  const [status, setStatus] = useState<VotingStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    function load() {
      getVotingStatus()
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
