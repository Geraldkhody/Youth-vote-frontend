// Mirrors the system's light/dark preference onto <html class="dark"> for
// Tailwind's `dark:` variant. The *logic* here matches the inline script in
// index.html byte-for-byte in intent (keep the two in sync if either
// changes) — the inline copy runs first, synchronously, before first paint,
// so there is never a flash; this module re-applies the same result once
// React mounts and keeps listening for system-setting changes afterwards.
export function applyDarkClass(isDark: boolean): void {
  document.documentElement.classList.toggle('dark', isDark)
}

export function watchSystemTheme(media: MediaQueryList = window.matchMedia('(prefers-color-scheme: dark)')): () => void {
  applyDarkClass(media.matches)

  const handleChange = (event: MediaQueryListEvent) => applyDarkClass(event.matches)
  media.addEventListener('change', handleChange)

  return () => media.removeEventListener('change', handleChange)
}
