import { ArrowUp } from 'lucide-react'
import { useScrolledPast } from '../hooks/useScrolledPast.js'

/** Appears once the page has been scrolled down by more than one screen. */
export default function BackToTop() {
  const [pageTop, visible] = useScrolledPast('100%')

  const goUp = () => {
    // Keyboard users continue from the top as well, not from the button that disappears.
    document.getElementById('home-link').focus({ preventScroll: true })
    const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: lessMotion ? 'instant' : 'smooth' })
  }

  return (
    <>
      <span ref={pageTop} aria-hidden="true" className="absolute top-0 left-0 size-px" />
      <button
        type="button"
        onClick={goUp}
        aria-label="Back to top"
        title="Back to top"
        className={`fixed right-4 bottom-4 z-20 grid size-12 place-items-center rounded-full bg-brand text-white shadow-lg transition-[opacity,translate,visibility] duration-200 hover:bg-brand-dark sm:right-6 sm:bottom-6 ${
          visible ? '' : 'invisible translate-y-3 opacity-0'
        }`}
      >
        <ArrowUp aria-hidden="true" className="size-5" />
      </button>
    </>
  )
}
