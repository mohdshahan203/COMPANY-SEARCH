import { useCallback, useEffect, useRef, useState } from 'react'

const root = document.documentElement

/** Gives the browser bar on phones the same colour as the top of the page. */
function colourBrowserBar() {
  const surface = getComputedStyle(root).getPropertyValue('--color-surface').trim()
  document.querySelector('meta[name=theme-color]').content = surface
}

/**
 * Light or dark. The script in index.html has already chosen the theme before the first
 * paint (the saved choice, otherwise the device setting), so the page never flashes white.
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => root.dataset.theme)
  const chosen = useRef(theme) // the page itself follows a moment later, too late for quick clicks

  useEffect(colourBrowserBar, [])

  const toggle = useCallback(() => {
    const next = chosen.current === 'dark' ? 'light' : 'dark'
    chosen.current = next
    const apply = () => {
      root.dataset.theme = next
      colourBrowserBar()
    }
    setTheme(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      // Storage can be blocked. The theme then lasts until the page is closed.
    }

    // The browser fades between two pictures of the page. Animating the colours of
    // hundreds of cards one by one would be slow.
    const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || lessMotion) return apply()
    document.startViewTransition(apply).ready.catch(() => {}) // skipped by a second click: fine
  }, [])

  return [theme, toggle]
}
