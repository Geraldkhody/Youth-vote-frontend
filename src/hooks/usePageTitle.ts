import { useEffect } from 'react'
import { EVENT_NAME } from '../config'

// Sets document.title to "<page> | <event name>" for every public page, so
// browser tabs/history/bookmarks show something meaningful per route.
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} | ${EVENT_NAME}`
  }, [title])
}
