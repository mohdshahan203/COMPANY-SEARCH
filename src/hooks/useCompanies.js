import { useCallback, useEffect, useState } from 'react'
import { parseCompanies } from '../data/parseCompanies.js'
import csvUrl from '../../companies.csv?url'

/** Loads the original CSV file. There is no converted copy that could drift from it. */
export function useCompanies() {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ status: 'loading', companies: [] })

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const response = await fetch(csvUrl, { signal: controller.signal })
        if (!response.ok) throw new Error(`The server answered with ${response.status}`)
        const companies = parseCompanies(await response.text())
        setState({ status: 'ready', companies })
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Could not load companies', error)
        setState({ status: 'error', companies: [] })
      }
    }

    load()
    return () => controller.abort()
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading', companies: [] })
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, retry }
}
