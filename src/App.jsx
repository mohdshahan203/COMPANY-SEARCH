import { useCallback, useDeferredValue, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import BackToTop from './components/BackToTop.jsx'
import CompanyDetails from './components/CompanyDetails.jsx'
import ExampleSearches from './components/ExampleSearches.jsx'
import Filters from './components/Filters.jsx'
import { ErrorState, LoadingState, NoResults, QueryProblem } from './components/PageStates.jsx'
import Panel from './components/Panel.jsx'
import { ActiveFilters, ResultList, ResultsToolbar } from './components/Results.jsx'
import SearchBar from './components/SearchBar.jsx'
import SearchNotice from './components/SearchNotice.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import { useCompanies } from './hooks/useCompanies.js'
import { useUrlState } from './hooks/useUrlState.js'
import { countCompanies } from './lib/format.js'
import { queryProblem } from './lib/queryProblem.js'
import { applyFilters, countOptions, sortResults } from './lib/results.js'
import { createNameIndex } from './lib/similar.js'
import { createSearchEngine } from './search/searchEngine.js'

export default function App() {
  const { status, companies, retry } = useCompanies()
  const [url, updateUrl] = useUrlState()

  return (
    <>
      <header className="bg-surface">
        <div className="mx-auto max-w-6xl px-4 pt-4 pb-3 sm:px-6">
          <div className="flex items-center justify-between">
            <a
              id="home-link"
              href={window.location.pathname}
              className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold tracking-tight text-ink"
            >
              <span className="grid size-7 place-items-center rounded-lg bg-brand text-white">
                <Search aria-hidden="true" className="size-4" strokeWidth={2.5} />
              </span>
              Filesure
            </a>
            <ThemeToggle />
          </div>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-balance text-ink sm:text-3xl">
            Find the right company, even from an old or misspelled name
          </h1>
        </div>
      </header>

      {/* Outside the header: a sticky element can only stick while its parent is on screen. */}
      <SearchBar value={url.query} onChange={(query) => updateUrl({ query })} />
      <div className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 pb-6 sm:px-6 sm:pb-8">
          {!url.query.trim() && <ExampleSearches onSelect={(query) => updateUrl({ query })} />}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-8">
        {status === 'loading' && <LoadingState />}
        {status === 'error' && <ErrorState onRetry={retry} />}
        {status === 'ready' && <Directory companies={companies} url={url} updateUrl={updateUrl} />}
      </main>

      <BackToTop />
    </>
  )
}

const uniqueSorted = (values) => [...new Set(values)].sort()

/** query -> search -> filter -> sort -> list. Each step is a plain function. */
function Directory({ companies, url, updateUrl }) {
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Prepared once, when the data arrives.
  const engine = useMemo(() => createSearchEngine(companies), [companies])
  const nameIndex = useMemo(() => createNameIndex(companies), [companies])
  const options = useMemo(
    () => ({
      states: uniqueSorted(companies.map((c) => c.state)),
      statuses: uniqueSorted(companies.map((c) => c.status)),
    }),
    [companies],
  )

  // Deferred: if results can't keep up, typing stays smooth and the list follows.
  const query = useDeferredValue(url.query)
  const problem = queryProblem(query)
  const hasQuery = problem !== 'blank'
  const search = useMemo(() => {
    if (!problem) return engine.search(query)
    // Nothing typed yet shows every company; a search that can't be read shows none.
    const shown = problem === 'blank' ? companies : []
    return { results: shown.map((company) => ({ company })), corrections: [], ignored: [] }
  }, [engine, companies, query, problem])

  const { states, statuses, sort } = url
  const results = useMemo(
    () => sortResults(applyFilters(search.results, { states, statuses }), sort),
    [search, states, statuses, sort],
  )

  const openByCin = useCallback((cin) => updateUrl({ cin }), [updateUrl])
  const openCompany = url.cin && companies.find((company) => company.cin === url.cin)
  const filters = (
    <Filters
      options={options}
      counts={countOptions(search.results, url)}
      selected={url}
      onChange={updateUrl}
    />
  )

  return (
    <div className="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-10">
      <aside aria-label="Filters" className="hidden lg:block">
        {filters}
      </aside>

      <section aria-label="Companies" className="min-w-0">
        <ResultsToolbar
          count={results.length}
          sort={sort}
          hasQuery={hasQuery}
          filterCount={states.length + statuses.length}
          onSort={(value) => updateUrl({ sort: value })}
          onOpenFilters={() => setFiltersOpen(true)}
        />
        <ActiveFilters states={states} statuses={statuses} onChange={updateUrl} />

        {results.length > 0 ? (
          <>
            <SearchNotice
              corrections={search.corrections}
              ignored={search.ignored}
              partial={search.partial}
              formerNameCount={results.filter((r) => r.matchedOn === 'oldName').length}
            />
            <ResultList
              key={JSON.stringify([query, states, statuses, sort])}
              results={results}
              sameNameCount={nameIndex.sameNameCount}
              onOpen={openByCin}
            />
          </>
        ) : problem && hasQuery ? (
          <QueryProblem problem={problem} onClearSearch={() => updateUrl({ query: '' })} />
        ) : (
          <NoResults
            query={query}
            isNumber={search.isNumber}
            hiddenByFilters={search.results.length}
            onClearFilters={() => updateUrl({ states: [], statuses: [] })}
            onClearSearch={() => updateUrl({ query: '' })}
          />
        )}
      </section>

      {filtersOpen && (
        <Panel
          title="Filters"
          onClose={() => setFiltersOpen(false)}
          footer={
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="min-h-11 w-full rounded-lg bg-brand font-medium text-white hover:bg-brand-dark"
            >
              Show {countCompanies(results.length)}
            </button>
          }
        >
          {filters}
        </Panel>
      )}

      {openCompany && (
        <CompanyDetails
          key={openCompany.cin}
          company={openCompany}
          similar={nameIndex.similarTo(openCompany)}
          onOpen={openByCin}
          onClose={() => updateUrl({ cin: '' })}
        />
      )}
    </div>
  )
}
