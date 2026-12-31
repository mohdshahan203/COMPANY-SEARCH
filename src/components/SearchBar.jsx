import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useScrolledPast } from '../hooks/useScrolledPast.js'
import { queryProblem } from '../lib/queryProblem.js'

/** Stays at the top of the screen while the results scroll underneath. */
export default function SearchBar({ value, onChange }) {
  const inputRef = useRef(null)
  const [barStart, stuck] = useScrolledPast()
  const [submittedBlank, setSubmittedBlank] = useState(false)

  const problem = queryProblem(value)
  const showBlankHint = submittedBlank && problem === 'blank'
  const invalid = showBlankHint || (problem && problem !== 'blank')

  // "/" jumps to the search box, as in most professional tools.
  useEffect(() => {
    const onKeyDown = (event) => {
      const isTyping = event.target.closest('input:not([type=checkbox]), select, textarea')
      if (event.key !== '/' || isTyping || document.querySelector('dialog[open]')) return
      event.preventDefault()
      inputRef.current.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const change = (text) => {
    setSubmittedBlank(false)
    onChange(text)
    // A new search starts at its first result, not halfway down the previous list.
    if (stuck) barStart.current.scrollIntoView()
  }

  const clear = () => {
    change('')
    inputRef.current.focus()
  }

  const submit = (event) => {
    event.preventDefault()
    if (problem === 'blank') setSubmittedBlank(true)
    else inputRef.current.blur() // results are already live; this closes the phone keyboard
  }

  return (
    <>
      <div ref={barStart} aria-hidden="true" className="-mb-px h-px" />
      <div
        className={`sticky top-0 z-10 border-b bg-surface py-2 transition-[border-color,box-shadow] duration-200 ${
          stuck ? 'border-line shadow-md' : 'border-transparent'
        }`}
      >
        <form role="search" onSubmit={submit} className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative">
            <label htmlFor="company-search" className="sr-only">
              Company name, former name or registration number
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
            />
            <input
              ref={inputRef}
              id="company-search"
              type="text"
              enterKeyHint="search"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck="false"
              maxLength={300} // more than a search may have, so that too long can be explained
              value={value}
              onChange={(event) => change(event.target.value)}
              onKeyDown={(event) => event.key === 'Escape' && clear()}
              placeholder="Name, former name or CIN"
              aria-invalid={invalid ? true : undefined}
              aria-describedby={showBlankHint ? 'search-hint' : undefined}
              className="h-14 w-full rounded-xl border border-control bg-surface pr-14 pl-12 text-base text-ink shadow-sm placeholder:text-muted focus:border-link focus:ring-4 focus:ring-link/15 focus:outline-none aria-invalid:border-danger aria-invalid:focus:ring-danger/15 sm:text-lg"
            />
            {value ? (
              <button
                type="button"
                onClick={clear}
                aria-label="Clear search"
                className="absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 rounded border border-line bg-canvas px-2 py-0.5 font-mono text-sm text-muted lg:block"
              >
                /
              </kbd>
            )}
          </div>
          {showBlankHint && (
            <p id="search-hint" role="alert" className="mt-2 text-sm font-medium text-danger">
              The search is empty. Type a company name, a former name or a CIN.
            </p>
          )}
        </form>
      </div>
    </>
  )
}
