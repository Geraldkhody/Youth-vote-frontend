import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PublicHeader } from '../PublicHeader/PublicHeader'
import { Footer } from './Footer'

// Shared shell for every public route: skip link, sticky header, a single
// <main> landmark, and the footer. On every route change it scrolls to top
// (unless the new URL has a hash, e.g. a rankings deep link) and moves
// focus to <main> so screen reader users hear the new page announced.
export function PublicLayout() {
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (!location.hash) {
      window.scrollTo(0, 0)
    }
    mainRef.current?.focus()
  }, [location.pathname, location.hash])

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <PublicHeader />
      <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
