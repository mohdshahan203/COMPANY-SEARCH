import { useCallback, useEffect, useRef, useState } from 'react'

/** Browsers limit how often the address may change, so wait for a short pause in typing. */
const URL_DELAY_MS = 300

const read = () => {
  const params = new URLSearchParams(window.location.search)
  return {
    query: params.get('q') ?? '',
    states: params.getAll('state'),
    statuses: params.getAll('status'),
    sort: params.get('sort') ?? 'relevance',
    cin: params.get('company') ?? '',
  }
}

const showInUrl = (state) => window.history.replaceState(window.history.state, '', toUrl(state))

const toUrl = ({ query, states, statuses, sort, cin }) => {
  const params = new URLSearchParams()
  if (query.trim()) params.set('q', query)
  states.forEach((state) => params.append('state', state))
  statuses.forEach((status) => params.append('status', status))
  if (sort !== 'relevance') params.set('sort', sort)
  if (cin) params.set('company', cin)
  const search = params.toString()
  return search ? `?${search}` : window.location.pathname
}

/**
 * Keeps the search in the address bar, so a result can be bookmarked or sent to
 * a colleague, and the Back button closes an open company.
 *
 * React holds the real state and the address bar only follows it. Reading the
 * state back from the address would lose clicks whenever the browser delays it.
 */
export function useUrlState() {
  const [state, setState] = useState(read)
  const latest = useRef(state)
  const timer = useRef(null)
  const closing = useRef(false)

  useEffect(() => {
    const onBack = () => {
      clearTimeout(timer.current)
      if (closing.current) {
        // Our own step back, after closing a company. It arrives a moment later, so
        // something may have been typed already: keep that, and let the address follow.
        closing.current = false
        showInUrl(latest.current)
        return
      }
      latest.current = read()
      setState(latest.current)
    }
    window.addEventListener('popstate', onBack)
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('popstate', onBack)
    }
  }, [])

  const update = useCallback((changes) => {
    const previous = latest.current
    const next = { ...previous, ...changes }
    latest.current = next
    setState(next)

    const { history } = window
    clearTimeout(timer.current)

    // Opening a company adds one step to the history and closing it takes that step
    // back, so the Back button never reopens a company that was already closed.
    if (next.cin && !previous.cin) {
      closing.current = false
      showInUrl(previous) // Back must return to the search as it was at this moment
      history.pushState({ openedHere: true }, '', toUrl(next))
    } else if (!next.cin && previous.cin && history.state?.openedHere) {
      closing.current = true
      history.back()
    } else {
      timer.current = setTimeout(() => showInUrl(next), URL_DELAY_MS)
    }
  }, [])

  return [state, update]
}
