import { memo, useState } from 'react'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { countCompanies } from '../lib/format.js'
import { SORT_OPTIONS } from '../lib/results.js'
import CompanyCard from './CompanyCard.jsx'

const PAGE_SIZE = 20

export function ResultsToolbar({ count, sort, hasQuery, filterCount, onSort, onOpenFilters }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 aria-live="polite" className="text-base font-semibold text-ink">
        {countCompanies(count)}
      </h2>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenFilters}
          className="flex h-11 items-center gap-2 rounded-lg border border-control bg-surface px-3 text-sm font-medium text-ink hover:bg-canvas lg:hidden"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          Filters{filterCount > 0 && ` (${filterCount})`}
        </button>
        <div className="relative">
          <select
            aria-label="Sort companies"
            value={sort}
            onChange={(event) => onSort(event.target.value)}
            className="h-11 cursor-pointer appearance-none rounded-lg border border-control bg-surface pr-9 pl-3 text-sm font-medium text-ink hover:bg-canvas lg:h-10"
          >
            {Object.entries(SORT_OPTIONS).map(([value, label]) => (
              <option key={value} value={value}>
                {value === 'relevance' && !hasQuery ? 'Default order' : label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
          />
        </div>
      </div>
    </div>
  )
}

export function ActiveFilters({ states, statuses, onChange }) {
  if (states.length + statuses.length === 0) return null
  const chips = [
    ...statuses.map((value) => ({
      value,
      remove: () => onChange({ statuses: statuses.filter((s) => s !== value) }),
    })),
    ...states.map((value) => ({
      value,
      remove: () => onChange({ states: states.filter((s) => s !== value) }),
    })),
  ]
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {chips.map(({ value, remove }) => (
        <button
          key={value}
          type="button"
          onClick={remove}
          aria-label={`Remove filter ${value}`}
          className="flex min-h-11 items-center gap-1.5 rounded-lg bg-brand-soft px-3 text-sm font-medium text-link-strong hover:bg-brand/15 lg:min-h-8"
        >
          {value}
          <X aria-hidden="true" className="size-4" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange({ states: [], statuses: [] })}
        className="min-h-11 px-2 text-sm font-medium text-link hover:text-link-strong hover:underline lg:min-h-8"
      >
        Clear filters
      </button>
    </div>
  )
}

/**
 * The parent gives this a new `key` per search, which resets it to the first page.
 * `memo` skips redrawing hundreds of cards when only something else changed, such as
 * a company being opened.
 */
export const ResultList = memo(function ResultList({ results, sameNameCount, onOpen }) {
  const [visible, setVisible] = useState(PAGE_SIZE)
  const remaining = results.length - visible

  return (
    <>
      <ul className="space-y-3">
        {results.slice(0, visible).map((result) => (
          <li key={result.company.cin}>
            <CompanyCard
              result={result}
              sameNameCount={sameNameCount(result.company)}
              onOpen={onOpen}
            />
          </li>
        ))}
      </ul>
      {remaining > 0 && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setVisible(visible + PAGE_SIZE)}
            className="min-h-11 rounded-lg border border-control bg-surface px-5 text-sm font-medium text-ink hover:bg-canvas"
          >
            Show {Math.min(PAGE_SIZE, remaining)} more
          </button>
          <p className="mt-2 text-sm text-muted">
            Showing {visible} of {results.length}
          </p>
        </div>
      )}
    </>
  )
})
