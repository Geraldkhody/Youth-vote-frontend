import { useEffect, useState } from 'react'
import { getNominees } from '../api/client'

// Lazily loads just the nominee count for one category -- used by category
// cards so the list of categories can render immediately and each count
// label fills in as it arrives, instead of blocking the whole page on
// every category's nominees.
export function useNomineeCount(categoryId: number) {
  const [count, setCount] = useState<number | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    getNominees(categoryId)
      .then((nominees) => {
        if (!cancelled) setCount(nominees.length)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [categoryId])

  return { count, error }
}
