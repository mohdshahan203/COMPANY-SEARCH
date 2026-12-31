import { useEffect, useRef, useState } from 'react'

/**
 * Tells whether an element has been scrolled off the top of the screen. The browser reports
 * only the moment it changes, so nothing runs while the page is scrolling.
 *
 * `margin` moves the line: "100%" means one screen height further down.
 */
export function useScrolledPast(margin = '0px') {
  const ref = useRef(null)
  const [past, setPast] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: `${margin} 0px 0px 0px` },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [margin])

  return [ref, past]
}
