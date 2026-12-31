import { CircleAlert, CloudOff, FunnelX, SearchX } from 'lucide-react'
import { MAX_QUERY_LENGTH } from '../lib/queryProblem.js'

/** What the results area shows when there are no results to show. */

const primaryButton =
  'min-h-11 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-dark'

/** Same shape as the real cards, so nothing jumps when the data arrives. */
export function LoadingState() {
  return (
    <div role="status">
      <span className="sr-only">Loading companies</span>
      <div aria-hidden="true" className="animate-pulse space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-line bg-surface p-5">
            <div className="h-6 w-3/5 rounded bg-line" />
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {[0, 1, 2, 3].map((j) => (
                <div key={j} className="h-9 rounded bg-canvas" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ErrorState({ onRetry }) {
  return (
    <Message icon={CloudOff} title="The company list didn’t load" role="alert">
      <p>Check your internet connection, then try again.</p>
      <button type="button" onClick={onRetry} className={`mt-5 ${primaryButton}`}>
        Try again
      </button>
    </Message>
  )
}

/** Two different situations: filters are hiding matches, or nothing matches at all. */
export function NoResults({ query, isNumber, hiddenByFilters, onClearFilters, onClearSearch }) {
  if (hiddenByFilters > 0) {
    return (
      <Message icon={FunnelX} title="No matches with these filters">
        <p>
          {hiddenByFilters === 1 ? '1 company matches' : `${hiddenByFilters} companies match`} your
          search in other states or statuses.
        </p>
        <button type="button" onClick={onClearFilters} className={`mt-5 ${primaryButton}`}>
          Clear filters
        </button>
      </Message>
    )
  }

  return (
    <Message icon={SearchX} title={`No company found for “${query.trim()}”`}>
      {isNumber ? (
        <p>
          No CIN here contains this number, or comes close to it. A full CIN has 21 characters. You
          can also enter only the last six digits.
        </p>
      ) : (
        <p>
          Small spelling mistakes are already covered. Try only the first word of the name, a former
          name, or the last six digits of the CIN.
        </p>
      )}
      <button type="button" onClick={onClearSearch} className={`mt-5 ${primaryButton}`}>
        Clear search
      </button>
    </Message>
  )
}

const PROBLEMS = {
  'too-long': {
    title: 'This search is too long',
    advice: `Use up to ${MAX_QUERY_LENGTH} characters. A company name, a former name or a CIN is enough.`,
  },
  'only-symbols': {
    title: 'This search has no letters or numbers',
    advice: 'Type a company name, a former name or a CIN.',
  },
  'other-script': {
    title: 'Please use English letters',
    advice: 'The company names here are written in English letters, for example “Kaveriya Foods”.',
  },
}

/** The search itself can't be used, which is different from finding nothing. */
export function QueryProblem({ problem, onClearSearch }) {
  const { title, advice } = PROBLEMS[problem]
  return (
    <Message icon={CircleAlert} title={title} role="alert">
      <p>{advice}</p>
      <button type="button" onClick={onClearSearch} className={`mt-5 ${primaryButton}`}>
        Clear search
      </button>
    </Message>
  )
}

function Message({ icon: Icon, title, role, children }) {
  return (
    <div role={role} className="rounded-xl border border-line bg-surface px-6 py-12 text-center">
      <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-brand-soft text-link">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <h2 className="text-lg font-semibold break-words text-ink">{title}</h2>
      <div className="mx-auto mt-2 max-w-md text-pretty">{children}</div>
    </div>
  )
}
