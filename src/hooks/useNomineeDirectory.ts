import { useEffect, useState } from 'react'
import { getCategories, getNominees, type Category, type NomineeSummary } from '../api/client'

export type NomineeLookupResult = {
  nominee: NomineeSummary
  category: Category
}

// There is no "look up a nominee by code" endpoint, so this loads every
// active category's nominees once and builds a code -> {nominee, category}
// map client-side. Used by the Vote page's nominee code lookup.
export function useNomineeDirectory() {
  const [directory, setDirectory] = useState<Map<string, NomineeLookupResult>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const categories = await getCategories()
        const nomineesByCategory = await Promise.all(categories.map((category) => getNominees(category.id)))

        if (cancelled) return

        const map = new Map<string, NomineeLookupResult>()
        categories.forEach((category, index) => {
          for (const nominee of nomineesByCategory[index]) {
            map.set(nominee.code.toUpperCase(), { nominee, category })
          }
        })
        setDirectory(map)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load nominees.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  function lookup(code: string): NomineeLookupResult | null {
    return directory.get(code.trim().toUpperCase()) ?? null
  }

  return { lookup, loading, error, isEmpty: directory.size === 0 }
}
